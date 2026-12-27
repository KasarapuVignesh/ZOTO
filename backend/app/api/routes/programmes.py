"""Industry Experience Programmes: public catalogue + application form, and admin operations."""

from datetime import date

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, Request
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.api.deps import DB, CurrentUser, columns, get_or_404
from app.constants import SEAT_STATUSES, BatchStatus, EnrolmentStatus
from app.core.config import get_settings
from app.models import Batch, Enrolment, Mentor, Programme, StudentPayment, TalentApplication
from app.schemas import (
    ApplicationAck,
    ApplicationIn,
    BatchIn,
    BatchOut,
    BatchPublic,
    BatchUpdate,
    EnrolmentOut,
    EnrolmentPage,
    EnrolmentUpdate,
    MentorIn,
    MentorOut,
    ProgrammeIn,
    ProgrammeOut,
    ProgrammePublic,
    StudentPaymentIn,
    TalentIn,
    TalentOut,
    TalentUpdate,
)
from app.services.notify import send_email
from app.services.rate_limit import enquiry_limiter

public = APIRouter(prefix="/public", tags=["public"])
router = APIRouter(tags=["programmes"])


# ---------- helpers ----------


def seats_taken(db: Session, batch_id: int) -> int:
    return db.scalar(
        select(func.count()).where(Enrolment.batch_id == batch_id, Enrolment.status.in_(SEAT_STATUSES))
    ) or 0


def _upcoming(db: Session, programme: Programme) -> list[BatchPublic]:
    out = []
    for b in programme.batches:
        if b.status == BatchStatus.open.value and b.end_date >= date.today():
            pb = BatchPublic.model_validate(b)
            pb.seats_left = max(b.capacity - seats_taken(db, b.id), 0)
            out.append(pb)
    return out


def _check_batch(db: Session, batch_id: int, programme_id: int, exclude_enrolment: int | None = None) -> Batch:
    batch = get_or_404(db, Batch, batch_id)
    if batch.programme_id != programme_id:
        raise HTTPException(status_code=422, detail="Batch belongs to a different programme")
    taken = seats_taken(db, batch.id)
    if exclude_enrolment is not None:
        current = db.get(Enrolment, exclude_enrolment)
        if current and current.batch_id == batch.id and current.status in SEAT_STATUSES:
            taken -= 1
    if taken >= batch.capacity:
        raise HTTPException(status_code=409, detail=f"{batch.name} is full")
    return batch


def _rate_limit(request: Request) -> None:
    ip = request.client.host if request.client else "unknown"
    if not enquiry_limiter.allow(f"student:{ip}", get_settings().enquiry_rate_limit_per_hour):
        raise HTTPException(status_code=429, detail="Too many submissions. Please email us directly.")


def _load_enrolment(db: Session, enrolment_id: int) -> Enrolment:
    e = db.scalar(
        select(Enrolment)
        .where(Enrolment.id == enrolment_id)
        .options(
            selectinload(Enrolment.payments),
            selectinload(Enrolment.programme),
            selectinload(Enrolment.batch),
            selectinload(Enrolment.mentor),
        )
        .execution_options(populate_existing=True)
    )
    if e is None:
        raise HTTPException(status_code=404, detail="Enrolment not found")
    return e


# ---------- public ----------


@public.get("/programmes", response_model=list[ProgrammePublic])
def public_programmes(db: DB):
    programmes = db.scalars(
        select(Programme)
        .where(Programme.is_active.is_(True))
        .options(selectinload(Programme.batches))
        .order_by(Programme.sort_order, Programme.id)
    ).all()
    result = []
    for p in programmes:
        out = ProgrammePublic.model_validate(p)
        out.upcoming_batches = _upcoming(db, p)
        result.append(out)
    return result


@public.get("/programmes/{slug}", response_model=ProgrammePublic)
def public_programme(slug: str, db: DB):
    p = db.scalar(
        select(Programme)
        .where(Programme.slug == slug, Programme.is_active.is_(True))
        .options(selectinload(Programme.batches))
    )
    if p is None:
        raise HTTPException(status_code=404, detail="Programme not found")
    out = ProgrammePublic.model_validate(p)
    out.upcoming_batches = _upcoming(db, p)
    return out


@public.post("/applications", response_model=ApplicationAck, status_code=201)
def apply(data: ApplicationIn, request: Request, background: BackgroundTasks, db: DB):
    if data.website:
        return ApplicationAck(reference="ZS-0", message="Thanks! We'll be in touch.")
    if not data.accept_terms:
        raise HTTPException(status_code=422, detail="Please accept the programme terms and refund policy")
    _rate_limit(request)

    programme = db.get(Programme, data.programme_id)
    if programme is None or not programme.is_active:
        raise HTTPException(status_code=422, detail="Please choose an available programme")
    if data.batch_id is not None:
        batch = db.get(Batch, data.batch_id)
        if batch is None or batch.programme_id != programme.id or batch.status != "open":
            raise HTTPException(status_code=422, detail="Please choose an open batch for this programme")
        if seats_taken(db, batch.id) >= batch.capacity:
            raise HTTPException(status_code=409, detail="This batch is full. Choose another batch or apply without one.")

    values = columns(data, exclude={"website", "accept_terms"})
    values["email"] = values["email"].lower()
    enrolment = Enrolment(**values, fee_inr=programme.price_inr, status="applied")
    db.add(enrolment)
    db.commit()

    settings = get_settings()
    if settings.notify_email:
        background.add_task(
            send_email,
            settings.notify_email,
            f"[ZOTO] New student application #{enrolment.id}: {enrolment.name}",
            f"{enrolment.name} ({enrolment.college}, {enrolment.year_of_study}) applied for {programme.name}.\n"
            f"Email: {enrolment.email}\nPhone: {enrolment.phone}\nSkill level: {enrolment.skill_level}\n\n"
            f"{enrolment.motivation or ''}",
        )
    return ApplicationAck(
        reference=f"ZS-{enrolment.id:04d}",
        message="Application received. Our team will review it and contact you within two working days "
        "with batch confirmation and payment details.",
    )


@public.post("/talent", response_model=ApplicationAck, status_code=201)
def talent_interest(data: TalentIn, request: Request, db: DB):
    if data.website:
        return ApplicationAck(reference="ZT-0", message="Thanks!")
    _rate_limit(request)
    t = TalentApplication(**columns(data, exclude={"website"}))
    t.email = t.email.lower()
    db.add(t)
    db.commit()
    return ApplicationAck(reference=f"ZM-{t.id:04d}", message="Thanks for your interest. We'll get back to you soon.")


# ---------- admin: programmes ----------


def _programme_out(db: Session, p: Programme) -> ProgrammeOut:
    out = ProgrammeOut.model_validate(p)
    out.upcoming_batches = _upcoming(db, p)
    return out


@router.get("/programmes", response_model=list[ProgrammeOut])
def list_programmes(db: DB, _: CurrentUser):
    rows = db.scalars(
        select(Programme).options(selectinload(Programme.batches)).order_by(Programme.sort_order, Programme.id)
    ).all()
    return [_programme_out(db, p) for p in rows]


def _save(db: Session, obj, conflict: str):
    db.add(obj)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail=conflict)
    db.refresh(obj)
    return obj


@router.post("/programmes", response_model=ProgrammeOut, status_code=201)
def create_programme(data: ProgrammeIn, db: DB, _: CurrentUser):
    p = _save(db, Programme(**columns(data, mode="python")), "A programme with this slug already exists")
    return _programme_out(db, p)


@router.put("/programmes/{programme_id}", response_model=ProgrammeOut)
def update_programme(programme_id: int, data: ProgrammeIn, db: DB, _: CurrentUser):
    p = get_or_404(db, Programme, programme_id)
    for k, v in columns(data).items():
        setattr(p, k, v)
    p.syllabus = [b.model_dump() for b in data.syllabus]
    return _programme_out(db, _save(db, p, "A programme with this slug already exists"))


# ---------- admin: batches ----------


def _batch_out(db: Session, b: Batch) -> BatchOut:
    out = BatchOut.model_validate(b)
    out.programme_name = b.programme.name
    out.seats_taken = seats_taken(db, b.id)
    enrolments = db.scalars(select(Enrolment).where(Enrolment.batch_id == b.id)).all()
    out.paid_count = sum(1 for e in enrolments if e.amount_paid_inr >= e.fee_inr and e.amount_paid_inr > 0)
    out.collected_inr = float(sum((e.amount_paid_inr for e in enrolments), 0))
    return out


@router.get("/batches", response_model=list[BatchOut])
def list_batches(db: DB, _: CurrentUser, programme_id: int | None = None):
    stmt = select(Batch).options(selectinload(Batch.programme)).order_by(Batch.start_date.desc())
    if programme_id:
        stmt = stmt.where(Batch.programme_id == programme_id)
    return [_batch_out(db, b) for b in db.scalars(stmt).all()]


@router.post("/batches", response_model=BatchOut, status_code=201)
def create_batch(data: BatchIn, db: DB, _: CurrentUser):
    get_or_404(db, Programme, data.programme_id)
    if data.end_date < data.start_date:
        raise HTTPException(status_code=422, detail="End date cannot be before start date")
    b = Batch(**columns(data))
    db.add(b)
    db.commit()
    db.refresh(b)
    return _batch_out(db, b)


@router.patch("/batches/{batch_id}", response_model=BatchOut)
def update_batch(batch_id: int, data: BatchUpdate, db: DB, _: CurrentUser):
    b = get_or_404(db, Batch, batch_id)
    for k, v in columns(data, exclude_unset=True).items():
        setattr(b, k, v)
    if b.end_date < b.start_date:
        raise HTTPException(status_code=422, detail="End date cannot be before start date")
    db.commit()
    return _batch_out(db, b)


# ---------- admin: mentors ----------


@router.get("/mentors", response_model=list[MentorOut])
def list_mentors(db: DB, _: CurrentUser):
    return [_mentor_out(m) for m in db.scalars(select(Mentor).order_by(Mentor.name)).all()]


@router.post("/mentors", response_model=MentorOut, status_code=201)
def create_mentor(data: MentorIn, db: DB, _: CurrentUser):
    m = Mentor(**columns(data))
    db.add(m)
    db.commit()
    db.refresh(m)
    return _mentor_out(m)


@router.put("/mentors/{mentor_id}", response_model=MentorOut)
def update_mentor(mentor_id: int, data: MentorIn, db: DB, _: CurrentUser):
    m = get_or_404(db, Mentor, mentor_id)
    for k, v in columns(data).items():
        setattr(m, k, v)
    db.commit()
    return _mentor_out(m)


def _mentor_out(m: Mentor) -> MentorOut:
    from app.api.routes.mentorship import mentor_out

    return mentor_out(m)


# ---------- admin: enrolments ----------


@router.get("/enrolments", response_model=EnrolmentPage)
def list_enrolments(
    db: DB,
    _: CurrentUser,
    programme_id: int | None = None,
    batch_id: int | None = None,
    status: EnrolmentStatus | None = None,
    q: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=100, le=500),
    offset: int = 0,
):
    stmt = select(Enrolment)
    if programme_id:
        stmt = stmt.where(Enrolment.programme_id == programme_id)
    if batch_id:
        stmt = stmt.where(Enrolment.batch_id == batch_id)
    if status:
        stmt = stmt.where(Enrolment.status == status.value)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(
            func.lower(Enrolment.name).like(like),
            func.lower(Enrolment.email).like(like),
            func.lower(Enrolment.college).like(like),
        ))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(
        stmt.options(
            selectinload(Enrolment.payments),
            selectinload(Enrolment.programme),
            selectinload(Enrolment.batch),
            selectinload(Enrolment.mentor),
        )
        .order_by(Enrolment.created_at.desc(), Enrolment.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    return EnrolmentPage(items=[EnrolmentOut.model_validate(e) for e in rows], total=total)


@router.get("/enrolments/{enrolment_id}", response_model=EnrolmentOut)
def get_enrolment(enrolment_id: int, db: DB, _: CurrentUser):
    return _load_enrolment(db, enrolment_id)


@router.patch("/enrolments/{enrolment_id}", response_model=EnrolmentOut)
def update_enrolment(enrolment_id: int, data: EnrolmentUpdate, db: DB, _: CurrentUser):
    e = _load_enrolment(db, enrolment_id)
    values = columns(data, exclude_unset=True)
    new_status = values.get("status", e.status)

    # Taking a seat (or moving batch) must respect batch capacity.
    target_batch = values.get("batch_id", e.batch_id)
    if target_batch is not None and new_status in SEAT_STATUSES and (
        target_batch != e.batch_id or e.status not in SEAT_STATUSES
    ):
        _check_batch(db, target_batch, e.programme_id, exclude_enrolment=e.id)
    # Completion doesn't require a certificate (eligibility is separate), but the fee must be settled.
    if values.get("status") == "completed" and e.payment_status != "paid":
        raise HTTPException(status_code=422, detail="Fee must be fully paid before marking completed")
    if "mentor_id" in values and values["mentor_id"] is not None:
        get_or_404(db, Mentor, values["mentor_id"])
    if values.get("project_url") and e.review_status == "not_submitted" and "review_status" not in values:
        values["review_status"] = "submitted"

    for k, v in values.items():
        setattr(e, k, v)
    db.commit()
    return _load_enrolment(db, enrolment_id)


@router.post("/enrolments/{enrolment_id}/payments", response_model=EnrolmentOut)
def record_student_payment(enrolment_id: int, data: StudentPaymentIn, db: DB, _: CurrentUser):
    e = _load_enrolment(db, enrolment_id)
    if data.kind.value == "payment":
        if e.status in ("rejected", "refunded"):
            raise HTTPException(status_code=422, detail=f"Cannot take payment for a {e.status} application")
        if data.amount_inr > e.balance_inr:
            raise HTTPException(status_code=422, detail=f"Payment exceeds balance of ₹{e.balance_inr}")
        if e.batch_id and e.status not in SEAT_STATUSES:
            _check_batch(db, e.batch_id, e.programme_id, exclude_enrolment=e.id)
        e.amount_paid_inr += data.amount_inr
        if e.amount_paid_inr >= e.fee_inr and e.status in ("applied", "confirmed"):
            e.status = "enrolled"
    else:
        if data.amount_inr > e.amount_paid_inr:
            raise HTTPException(status_code=422, detail=f"Refund exceeds amount paid (₹{e.amount_paid_inr})")
        e.amount_paid_inr -= data.amount_inr
        if e.amount_paid_inr == 0:
            e.status = "refunded"
    e.payments.append(StudentPayment(
        kind=data.kind.value, amount_inr=data.amount_inr, paid_date=data.paid_date or date.today(),
        method=data.method, reference=data.reference,
    ))
    db.commit()
    return _load_enrolment(db, enrolment_id)


@router.post("/enrolments/{enrolment_id}/certificate", response_model=EnrolmentOut)
def issue_certificate(enrolment_id: int, db: DB, _: CurrentUser):
    e = _load_enrolment(db, enrolment_id)
    if e.certificate_no:
        raise HTTPException(status_code=409, detail=f"Certificate {e.certificate_no} already issued")
    if not e.certificate_eligible:
        raise HTTPException(status_code=422, detail="Not eligible: " + "; ".join(e.certificate_gaps))
    year = date.today().year
    prefix = f"ZOTO-C-{year}-"
    last = db.scalar(
        select(Enrolment.certificate_no)
        .where(Enrolment.certificate_no.like(f"{prefix}%"))
        .order_by(Enrolment.certificate_no.desc())
    )
    seq = int(last.removeprefix(prefix)) + 1 if last else 1
    e.certificate_no = f"{prefix}{seq:04d}"
    e.certificate_issued_on = date.today()
    e.status = "completed"
    db.commit()
    return _load_enrolment(db, enrolment_id)


# ---------- admin: trainer / mentor / developer interest ----------


@router.get("/talent", response_model=list[TalentOut])
def list_talent(db: DB, _: CurrentUser):
    return db.scalars(select(TalentApplication).order_by(TalentApplication.created_at.desc())).all()


@router.patch("/talent/{talent_id}", response_model=TalentOut)
def update_talent(talent_id: int, data: TalentUpdate, db: DB, _: CurrentUser):
    t = get_or_404(db, TalentApplication, talent_id)
    t.status = data.status.value
    db.commit()
    return t
