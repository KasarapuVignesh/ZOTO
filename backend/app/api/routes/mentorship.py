"""Mentorship marketplace: the core of the mobile app.

Three audiences share one booking record:
- students (role "student") browse mentors, request sessions, pay, attend and rate;
- mentors (role "mentor", linked to a Mentor profile) accept, schedule, run and close sessions;
- ZOTO staff set prices and payouts, record payments and refunds, and pay mentors.

Booking lifecycle:
    requested -> accepted -> confirmed (paid) -> completed
    requested -> declined (mentor)       requested/accepted -> cancelled (student)
    any open status -> cancelled (staff, refunds recorded separately)
"""

from datetime import UTC, datetime, timedelta
from decimal import ROUND_HALF_UP, Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.api.deps import DB, Account, CurrentUser, StudentUser, get_or_404
from app.constants import (
    MAX_OPEN_REQUESTS_PER_STUDENT,
    OPEN_BOOKING_STATUSES,
    STAFF_ROLES,
    BookingStatus,
    PayoutStatus,
)
from app.core.security import create_access_token, hash_password, verify_password
from app.models import Booking, Enrolment, Mentor, MentorSlot, Programme, StudentProfile, User
from app.schemas import (
    AccountDelete,
    AppProfile,
    BookingAdminUpdate,
    BookingFeedback,
    BookingIn,
    BookingOut,
    BookingPage,
    BookingPaymentIn,
    BookingPerson,
    BookingRefundIn,
    BookingStudent,
    MentorAccept,
    MentorAccountIn,
    MentorCard,
    MentorComplete,
    MentorDecline,
    MentorDetail,
    MentorOut,
    MentorPublic,
    MentorSchedule,
    MentorSummary,
    MyEnrolment,
    PasswordChange,
    PayoutIn,
    ProfileUpdate,
    ServicePrice,
    SlotIn,
    SlotOut,
    StudentProfileOut,
    StudentRegister,
    TokenOut,
    UserOut,
)
from app.services.rate_limit import SlidingWindowLimiter

public = APIRouter(prefix="/public", tags=["mentorship"])
app_router = APIRouter(prefix="/app", tags=["app"])
mentor_router = APIRouter(prefix="/mentor", tags=["mentor"])
router = APIRouter(tags=["mentorship"])  # staff

register_limiter = SlidingWindowLimiter()
ZERO = Decimal("0")


def now() -> datetime:
    return datetime.now(UTC)


def aware(dt: datetime) -> datetime:
    """SQLite drops tzinfo; treat naive values from the database as UTC."""
    return dt if dt.tzinfo else dt.replace(tzinfo=UTC)


# ---------- Helpers ----------


def services(db: Session) -> list[Programme]:
    return list(
        db.scalars(
            select(Programme)
            .where(Programme.kind == "service", Programme.is_active.is_(True))
            .order_by(Programme.sort_order, Programme.id)
        ).all()
    )


def price_for(mentor: Mentor, service: Programme) -> Decimal:
    override = (mentor.prices or {}).get(service.slug)
    return Decimal(str(override)) if override is not None else service.price_inr


def mentor_out(m: Mentor) -> MentorOut:
    out = MentorOut.model_validate(m)
    out.account_email = m.user.email if m.user and m.user.is_active else None
    return out


def _ratings(db: Session, mentor_ids: list[int]) -> dict[int, tuple[float | None, int, int]]:
    """mentor_id -> (avg rating, ratings count, completed sessions)."""
    rows = db.execute(
        select(
            Booking.mentor_id,
            func.avg(Booking.student_rating),
            func.count(Booking.student_rating),
            func.count(),
        )
        .where(Booking.mentor_id.in_(mentor_ids), Booking.status == "completed")
        .group_by(Booking.mentor_id)
    ).all()
    return {mid: (round(float(avg), 1) if avg is not None else None, n, done) for mid, avg, n, done in rows}


def _open_slots(db: Session, mentor_id: int, limit: int = 40) -> list[MentorSlot]:
    return list(
        db.scalars(
            select(MentorSlot)
            .where(
                MentorSlot.mentor_id == mentor_id,
                MentorSlot.is_booked.is_(False),
                MentorSlot.starts_at > now() + timedelta(hours=2),
            )
            .order_by(MentorSlot.starts_at)
            .limit(limit)
        ).all()
    )


def _card(m: Mentor, svc: list[Programme], stats, next_slot: datetime | None) -> MentorCard:
    rating, count, done = stats or (None, 0, 0)
    prices = [price_for(m, s) for s in svc]
    return MentorCard(
        **MentorPublic.model_validate(m).model_dump(),
        accepting_bookings=m.accepting_bookings,
        from_price_inr=min(prices) if prices else None,
        sessions_completed=done,
        rating=rating,
        ratings_count=count,
        next_slot=next_slot,
    )


def _visible_mentor(db: Session, mentor_id: int) -> Mentor:
    m = db.get(Mentor, mentor_id)
    if m is None or not m.is_public or not m.is_active:
        raise HTTPException(status_code=404, detail="Mentor not found")
    return m


def booking_out(b: Booking, audience: str) -> BookingOut:
    """Serialise a booking for 'student', 'mentor' or 'staff', hiding what that audience should not see."""
    prof = b.student.student_profile if b.student else None
    student = BookingStudent(
        id=b.student_id,
        name=b.student.full_name if b.student else "Deleted user",
        college=prof.college if prof else None,
        course=prof.course if prof else None,
        year_of_study=prof.year_of_study if prof else None,
        skill_level=prof.skill_level if prof else None,
        interests=prof.interests if prof else [],
        github_url=prof.github_url if prof else None,
        linkedin_url=prof.linkedin_url if prof else None,
        goals=prof.goals if prof else None,
    )
    if audience == "staff" and b.student:
        student.email, student.phone = b.student.email, b.student.phone
    m = b.mentor
    out = BookingOut(
        id=b.id,
        code=b.code,
        status=b.status,
        service_slug=b.programme.slug,
        service_name=b.programme.name,
        mentor=BookingPerson(id=m.id, name=m.name, title=m.title, company=m.company, photo_url=m.photo_url),
        student=student,
        topic=b.topic,
        details=b.details,
        preferred_time=b.preferred_time,
        scheduled_at=b.scheduled_at,
        duration_min=b.duration_min,
        meeting_link=b.meeting_link,
        decline_reason=b.decline_reason,
        fee_inr=b.fee_inr,
        payment_status=b.payment_status,
        amount_paid_inr=b.amount_paid_inr,
        mentor_notes=b.mentor_notes,
        student_rating=b.student_rating,
        student_feedback=b.student_feedback,
        created_at=b.created_at,
    )
    if audience == "student":
        if b.status != "confirmed" and b.status != "completed":
            out.meeting_link = None
        if b.status in ("requested", "accepted") and b.payment_status == "unpaid":
            out.payment_link = b.programme.payment_link
    else:
        out.mentor_payout_inr = b.mentor_payout_inr
        out.payout_status = PayoutStatus(b.payout_status)
        out.payout_paid_on = b.payout_paid_on
    if audience == "staff":
        out.paid_on, out.payment_ref = b.paid_on, b.payment_ref
        out.refunded_inr, out.refunded_on = b.refunded_inr, b.refunded_on
        out.admin_notes = b.admin_notes
    return out


def _load_booking(db: Session, booking_id: int) -> Booking:
    b = db.scalar(
        select(Booking)
        .options(
            joinedload(Booking.student).joinedload(User.student_profile),
            joinedload(Booking.mentor),
            joinedload(Booking.programme),
            joinedload(Booking.slot),
        )
        .where(Booking.id == booking_id)
    )
    if b is None:
        raise HTTPException(status_code=404, detail="Booking not found")
    return b


def _booking_query():
    return select(Booking).options(
        joinedload(Booking.student).joinedload(User.student_profile),
        joinedload(Booking.mentor),
        joinedload(Booking.programme),
    )


def _release_slot(b: Booking) -> None:
    if b.slot is not None:
        b.slot.is_booked = False


def _set_status(b: Booking, new: str, allowed_from: tuple[str, ...]) -> None:
    if b.status not in allowed_from:
        raise HTTPException(status_code=409, detail=f"This session is {b.status} and can't be changed that way")
    b.status = new


def _payout(b: Booking) -> Decimal:
    pct = Decimal(b.mentor.payout_pct) / Decimal(100)
    return (b.amount_paid_inr * pct).quantize(Decimal("1"), rounding=ROUND_HALF_UP)


# ---------- Public: browse mentors ----------


@public.get("/mentors", response_model=list[MentorCard])
def browse_mentors(db: DB, q: str | None = None, expertise: str | None = None):
    mentors = db.scalars(
        select(Mentor).where(Mentor.is_public.is_(True), Mentor.is_active.is_(True)).order_by(Mentor.name)
    ).all()
    if q:
        needle = q.lower().strip()
        mentors = [
            m for m in mentors
            if needle in " ".join([m.name, m.title or "", m.company or "", m.bio, *m.expertise]).lower()
        ]
    if expertise:
        mentors = [m for m in mentors if any(expertise.lower() == e.lower() for e in m.expertise)]
    svc = services(db)
    stats = _ratings(db, [m.id for m in mentors])
    next_slots = dict(
        db.execute(
            select(MentorSlot.mentor_id, func.min(MentorSlot.starts_at))
            .where(MentorSlot.is_booked.is_(False), MentorSlot.starts_at > now() + timedelta(hours=2))
            .group_by(MentorSlot.mentor_id)
        ).all()
    )
    cards = [_card(m, svc, stats.get(m.id), next_slots.get(m.id)) for m in mentors]
    # Bookable mentors with open slots first, then by sessions run.
    cards.sort(key=lambda c: (not c.accepting_bookings, c.next_slot is None, -c.sessions_completed))
    return cards


@public.get("/mentors/{mentor_id}", response_model=MentorDetail)
def mentor_detail(mentor_id: int, db: DB):
    m = _visible_mentor(db, mentor_id)
    svc = services(db)
    slots = _open_slots(db, m.id) if m.accepting_bookings else []
    card = _card(m, svc, _ratings(db, [m.id]).get(m.id), slots[0].starts_at if slots else None)
    reviews = db.execute(
        select(Booking.student_rating, Booking.student_feedback, Booking.updated_at)
        .where(Booking.mentor_id == m.id, Booking.student_rating.is_not(None))
        .order_by(Booking.updated_at.desc())
        .limit(10)
    ).all()
    return MentorDetail(
        **card.model_dump(),
        services=[
            ServicePrice(slug=s.slug, name=s.name, summary=s.summary, duration_label=s.duration_label,
                         price_inr=price_for(m, s))
            for s in svc
        ],
        open_slots=[SlotOut.model_validate(s) for s in slots],
        reviews=[{"rating": r, "text": t, "date": d.date().isoformat()} for r, t, d in reviews],
    )


# ---------- App accounts ----------


def _profile(user: User) -> AppProfile:
    return AppProfile(
        user=UserOut.model_validate(user),
        student=StudentProfileOut.model_validate(user.student_profile) if user.student_profile else None,
        mentor=mentor_out(user.mentor) if user.role == "mentor" and user.mentor else None,
    )


@app_router.post("/register", response_model=TokenOut, status_code=201)
def register(data: StudentRegister, request: Request, db: DB):
    if not data.accept_terms:
        raise HTTPException(status_code=422, detail="Please accept the terms and privacy policy")
    ip = request.client.host if request.client else "unknown"
    if not register_limiter.allow(f"register:{ip}", 10):
        raise HTTPException(status_code=429, detail="Too many sign-ups from this network. Try again later.")
    email = data.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists. Sign in instead.")
    user = User(email=email, full_name=data.full_name.strip(), phone=data.phone.strip(),
                hashed_password=hash_password(data.password), role="student")
    user.student_profile = StudentProfile(
        **data.model_dump(include=set(StudentProfile.__table__.columns.keys()) - {"user_id"}, mode="json")
    )
    db.add(user)
    db.commit()
    return TokenOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@app_router.get("/me", response_model=AppProfile)
def my_profile(user: Account):
    return _profile(user)


@app_router.patch("/me", response_model=AppProfile)
def update_profile(data: ProfileUpdate, user: Account, db: DB):
    if data.full_name:
        user.full_name = data.full_name.strip()
    if data.phone:
        user.phone = data.phone.strip()
    if data.student is not None:
        if user.role != "student":
            raise HTTPException(status_code=403, detail="Only students have a student profile")
        values = data.student.model_dump(mode="json")
        if user.student_profile is None:
            user.student_profile = StudentProfile(**values)
        else:
            for k, v in values.items():
                setattr(user.student_profile, k, v)
    if data.mentor is not None:
        if user.role != "mentor" or user.mentor is None:
            raise HTTPException(status_code=403, detail="Only mentors have a mentor profile")
        for k, v in data.mentor.model_dump().items():
            setattr(user.mentor, k, v)
        if data.full_name:
            user.mentor.name = user.full_name
    db.commit()
    return _profile(user)


@app_router.post("/me/password", status_code=204)
def change_password(data: PasswordChange, user: Account, db: DB):
    if not verify_password(data.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    user.hashed_password = hash_password(data.new_password)
    db.commit()


@app_router.post("/me/delete", status_code=204)
def delete_account(data: AccountDelete, user: Account, db: DB):
    """Play Store account deletion: removes personal data and closes open requests.

    Booking rows stay (with no personal data) because paid sessions are financial records.
    """
    if user.role in STAFF_ROLES:
        raise HTTPException(status_code=403, detail="Team accounts are managed by the founder")
    if not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Password is incorrect")
    if user.role == "student":
        for b in db.scalars(select(Booking).where(Booking.student_id == user.id,
                                                  Booking.status.in_(["requested", "accepted"]))).all():
            if b.payment_status == "unpaid":
                b.status = "cancelled"
                _release_slot(b)
    if user.mentor is not None:
        user.mentor.user_id = None
        user.mentor.accepting_bookings = False
    user.student_profile = None
    user.full_name = "Deleted user"
    user.email = f"deleted-{user.id}@deleted.zoto.invalid"
    user.phone = None
    user.hashed_password = hash_password(create_access_token(user.id))  # unguessable
    user.is_active = False
    db.commit()


@app_router.get("/enrolments", response_model=list[MyEnrolment])
def my_enrolments(user: StudentUser, db: DB):
    rows = db.scalars(
        select(Enrolment)
        .options(joinedload(Enrolment.programme), joinedload(Enrolment.batch), joinedload(Enrolment.payments))
        .where(func.lower(Enrolment.email) == user.email)
        .order_by(Enrolment.created_at.desc())
    ).unique().all()
    return [
        MyEnrolment(
            id=e.id, programme_name=e.programme.name, batch_name=e.batch.name if e.batch else None,
            batch_start=e.batch.start_date if e.batch else None, status=e.status,
            payment_status=e.payment_status, attendance_pct=e.attendance_pct, review_status=e.review_status,
            review_score=e.review_score, certificate_no=e.certificate_no,
        )
        for e in rows
    ]


# ---------- Students: bookings ----------


@app_router.post("/bookings", response_model=BookingOut, status_code=201)
def request_session(data: BookingIn, user: StudentUser, db: DB):
    if user.student_profile is None:
        raise HTTPException(status_code=409, detail="Complete your student profile first")
    mentor = _visible_mentor(db, data.mentor_id)
    if not mentor.accepting_bookings:
        raise HTTPException(status_code=409, detail="This mentor isn't taking bookings right now")
    service = next((s for s in services(db) if s.slug == data.service_slug), None)
    if service is None:
        raise HTTPException(status_code=422, detail="Unknown session type")
    waiting = db.scalar(
        select(func.count()).where(Booking.student_id == user.id, Booking.status.in_(["requested", "accepted"]))
    ) or 0
    if waiting >= MAX_OPEN_REQUESTS_PER_STUDENT:
        raise HTTPException(
            status_code=409,
            detail=f"You already have {waiting} requests waiting. Cancel one or wait for a reply first.",
        )

    slot = None
    if data.slot_id is not None:
        slot = db.get(MentorSlot, data.slot_id)
        if slot is None or slot.mentor_id != mentor.id:
            raise HTTPException(status_code=422, detail="That time isn't available")
        if slot.is_booked or aware(slot.starts_at) <= now() + timedelta(hours=2):
            raise HTTPException(status_code=409, detail="Someone just booked that time. Pick another.")
        slot.is_booked = True
    elif not (data.preferred_time or "").strip():
        raise HTTPException(status_code=422, detail="Pick a time, or tell the mentor when you're free")

    b = Booking(
        student_id=user.id, mentor_id=mentor.id, programme_id=service.id, slot_id=slot.id if slot else None,
        topic=data.topic.strip(), details=data.details, preferred_time=data.preferred_time,
        scheduled_at=slot.starts_at if slot else None, duration_min=slot.duration_min if slot else 45,
        fee_inr=price_for(mentor, service), status="requested",
    )
    db.add(b)
    db.commit()
    return booking_out(_load_booking(db, b.id), "student")


@app_router.get("/bookings", response_model=list[BookingOut])
def my_bookings(user: StudentUser, db: DB):
    rows = db.scalars(
        _booking_query().where(Booking.student_id == user.id).order_by(Booking.created_at.desc())
    ).unique().all()
    return [booking_out(b, "student") for b in rows]


def _my_booking(db: Session, booking_id: int, user: User) -> Booking:
    b = _load_booking(db, booking_id)
    if b.student_id != user.id:
        raise HTTPException(status_code=404, detail="Booking not found")
    return b


@app_router.get("/bookings/{booking_id}", response_model=BookingOut)
def my_booking(booking_id: int, user: StudentUser, db: DB):
    return booking_out(_my_booking(db, booking_id, user), "student")


@app_router.post("/bookings/{booking_id}/cancel", response_model=BookingOut)
def cancel_my_booking(booking_id: int, user: StudentUser, db: DB):
    b = _my_booking(db, booking_id, user)
    if b.payment_status != "unpaid":
        raise HTTPException(
            status_code=409, detail="This session is paid. Contact ZOTO to reschedule or cancel (refund policy applies)."
        )
    _set_status(b, "cancelled", ("requested", "accepted"))
    _release_slot(b)
    db.commit()
    return booking_out(b, "student")


@app_router.post("/bookings/{booking_id}/feedback", response_model=BookingOut)
def rate_session(booking_id: int, data: BookingFeedback, user: StudentUser, db: DB):
    b = _my_booking(db, booking_id, user)
    if b.status != "completed":
        raise HTTPException(status_code=409, detail="You can rate a session once it's completed")
    b.student_rating, b.student_feedback = data.rating, data.feedback
    db.commit()
    return booking_out(b, "student")


# ---------- Mentors ----------


def require_mentor(user: Account, db: DB) -> Mentor:
    if user.role != "mentor":
        raise HTTPException(status_code=403, detail="Mentors only")
    mentor = db.scalar(select(Mentor).where(Mentor.user_id == user.id))
    if mentor is None or not mentor.is_active:
        raise HTTPException(status_code=403, detail="Your mentor profile isn't active. Contact ZOTO.")
    return mentor


MentorUser = Annotated[Mentor, Depends(require_mentor)]


def _mentor_booking(db: Session, booking_id: int, mentor: Mentor) -> Booking:
    b = _load_booking(db, booking_id)
    if b.mentor_id != mentor.id:
        raise HTTPException(status_code=404, detail="Booking not found")
    return b


@mentor_router.get("/summary", response_model=MentorSummary)
def mentor_summary(mentor: MentorUser, db: DB):
    counts = dict(
        db.execute(
            select(Booking.status, func.count()).where(Booking.mentor_id == mentor.id).group_by(Booking.status)
        ).all()
    )
    done = db.scalars(
        select(Booking).where(Booking.mentor_id == mentor.id, Booking.status == "completed",
                              Booking.payment_status == "paid")
    ).all()
    rating, n, _ = _ratings(db, [mentor.id]).get(mentor.id, (None, 0, 0))
    return MentorSummary(
        pending_requests=counts.get("requested", 0),
        upcoming_sessions=counts.get("accepted", 0) + counts.get("confirmed", 0),
        completed_sessions=counts.get("completed", 0),
        earnings_pending_inr=sum((b.mentor_payout_inr or ZERO for b in done if b.payout_status == "pending"), ZERO),
        earnings_paid_inr=sum((b.mentor_payout_inr or ZERO for b in done if b.payout_status == "paid"), ZERO),
        rating=rating,
        ratings_count=n,
    )


@mentor_router.get("/bookings", response_model=list[BookingOut])
def mentor_bookings(mentor: MentorUser, db: DB, scope: str = "open"):
    q = _booking_query().where(Booking.mentor_id == mentor.id)
    if scope == "open":
        q = q.where(Booking.status.in_(OPEN_BOOKING_STATUSES))
    rows = db.scalars(q.order_by(Booking.scheduled_at.is_(None), Booking.scheduled_at, Booking.created_at)).unique().all()
    if scope != "open":
        rows = sorted(rows, key=lambda b: b.created_at, reverse=True)
    return [booking_out(b, "mentor") for b in rows]


@mentor_router.get("/bookings/{booking_id}", response_model=BookingOut)
def mentor_booking(booking_id: int, mentor: MentorUser, db: DB):
    return booking_out(_mentor_booking(db, booking_id, mentor), "mentor")


@mentor_router.post("/bookings/{booking_id}/accept", response_model=BookingOut)
def accept_booking(booking_id: int, data: MentorAccept, mentor: MentorUser, db: DB):
    b = _mentor_booking(db, booking_id, mentor)
    if data.scheduled_at is not None:
        if aware(data.scheduled_at) <= now():
            raise HTTPException(status_code=422, detail="Pick a time in the future")
        b.scheduled_at = data.scheduled_at
    if b.scheduled_at is None:
        raise HTTPException(status_code=422, detail="Set the session time before accepting")
    if data.meeting_link:
        b.meeting_link = data.meeting_link
    _set_status(b, "confirmed" if b.payment_status == "paid" else "accepted", ("requested",))
    db.commit()
    return booking_out(b, "mentor")


@mentor_router.post("/bookings/{booking_id}/decline", response_model=BookingOut)
def decline_booking(booking_id: int, data: MentorDecline, mentor: MentorUser, db: DB):
    b = _mentor_booking(db, booking_id, mentor)
    _set_status(b, "declined", ("requested",))
    b.decline_reason = data.reason
    _release_slot(b)
    db.commit()
    return booking_out(b, "mentor")


@mentor_router.patch("/bookings/{booking_id}", response_model=BookingOut)
def reschedule_booking(booking_id: int, data: MentorSchedule, mentor: MentorUser, db: DB):
    b = _mentor_booking(db, booking_id, mentor)
    if b.status not in ("accepted", "confirmed"):
        raise HTTPException(status_code=409, detail="Only upcoming sessions can be changed")
    if data.scheduled_at is not None:
        if aware(data.scheduled_at) <= now():
            raise HTTPException(status_code=422, detail="Pick a time in the future")
        b.scheduled_at = data.scheduled_at
    if data.meeting_link is not None:
        b.meeting_link = data.meeting_link
    db.commit()
    return booking_out(b, "mentor")


@mentor_router.post("/bookings/{booking_id}/complete", response_model=BookingOut)
def complete_booking(booking_id: int, data: MentorComplete, mentor: MentorUser, db: DB):
    b = _mentor_booking(db, booking_id, mentor)
    if b.scheduled_at and aware(b.scheduled_at) > now():
        raise HTTPException(status_code=409, detail="You can mark a session completed after it has started")
    _set_status(b, "completed", ("confirmed",))
    b.mentor_notes = data.notes
    db.commit()
    return booking_out(b, "mentor")


@mentor_router.get("/slots", response_model=list[SlotOut])
def my_slots(mentor: MentorUser, db: DB):
    return db.scalars(
        select(MentorSlot)
        .where(MentorSlot.mentor_id == mentor.id, MentorSlot.starts_at > now() - timedelta(hours=1))
        .order_by(MentorSlot.starts_at)
    ).all()


@mentor_router.post("/slots", response_model=SlotOut, status_code=201)
def add_slot(data: SlotIn, mentor: MentorUser, db: DB):
    starts = aware(data.starts_at)
    if starts <= now() + timedelta(hours=2):
        raise HTTPException(status_code=422, detail="Open times at least 2 hours ahead")
    if starts > now() + timedelta(days=60):
        raise HTTPException(status_code=422, detail="Open times up to 60 days ahead")
    slot = MentorSlot(mentor_id=mentor.id, starts_at=starts, duration_min=data.duration_min)
    db.add(slot)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="You already opened that time") from None
    return slot


@mentor_router.delete("/slots/{slot_id}", status_code=204)
def remove_slot(slot_id: int, mentor: MentorUser, db: DB):
    slot = db.get(MentorSlot, slot_id)
    if slot is None or slot.mentor_id != mentor.id:
        raise HTTPException(status_code=404, detail="Slot not found")
    if slot.is_booked:
        raise HTTPException(status_code=409, detail="A student has requested this time. Decline the request instead.")
    db.delete(slot)
    db.commit()


# ---------- Staff: founder controls ----------


@router.get("/bookings", response_model=BookingPage)
def list_bookings(
    db: DB, _: CurrentUser, status: BookingStatus | None = None, mentor_id: int | None = None,
    needs_action: bool = False, limit: int = 200,
):
    q = _booking_query()
    if status:
        q = q.where(Booking.status == status.value)
    if mentor_id:
        q = q.where(Booking.mentor_id == mentor_id)
    if needs_action:
        # waiting on payment, or completed but the mentor isn't paid yet
        q = q.where(
            ((Booking.status == "accepted") & (Booking.payment_status == "unpaid"))
            | ((Booking.status == "completed") & (Booking.payment_status == "paid") & (Booking.payout_status == "pending"))
        )
    rows = db.scalars(q.order_by(Booking.created_at.desc()).limit(min(limit, 500))).unique().all()
    total = len(rows)
    return BookingPage(items=[booking_out(b, "staff") for b in rows], total=total)


@router.get("/bookings/{booking_id}", response_model=BookingOut)
def get_booking(booking_id: int, db: DB, _: CurrentUser):
    return booking_out(_load_booking(db, booking_id), "staff")


@router.patch("/bookings/{booking_id}", response_model=BookingOut)
def update_booking(booking_id: int, data: BookingAdminUpdate, db: DB, _: CurrentUser):
    b = _load_booking(db, booking_id)
    values = data.model_dump(exclude_unset=True)
    new_status = values.pop("status", None)
    for k, v in values.items():
        setattr(b, k, v)
    if new_status and new_status != b.status:
        if b.status in ("completed", "declined", "cancelled") and new_status != "completed":
            raise HTTPException(status_code=409, detail=f"This session is already {b.status}")
        if new_status in ("cancelled", "declined"):
            _release_slot(b)
        if new_status == "confirmed" and b.payment_status != "paid":
            raise HTTPException(status_code=409, detail="Record the payment first")
        if new_status in ("accepted", "confirmed") and b.scheduled_at is None:
            raise HTTPException(status_code=422, detail="Set the session time first")
        b.status = new_status.value if hasattr(new_status, "value") else new_status
    db.commit()
    return booking_out(b, "staff")


@router.post("/bookings/{booking_id}/payment", response_model=BookingOut)
def record_booking_payment(booking_id: int, data: BookingPaymentIn, db: DB, _: CurrentUser):
    b = _load_booking(db, booking_id)
    if b.status in ("declined", "cancelled") or b.payment_status != "unpaid":
        raise HTTPException(status_code=409, detail="This session can't take a payment")
    b.amount_paid_inr, b.paid_on, b.payment_ref = data.amount_inr, data.paid_on, data.reference
    b.payment_status = "paid"
    b.mentor_payout_inr = _payout(b)
    if b.status == "accepted":
        b.status = "confirmed"
    db.commit()
    return booking_out(b, "staff")


@router.post("/bookings/{booking_id}/refund", response_model=BookingOut)
def refund_booking(booking_id: int, data: BookingRefundIn, db: DB, _: CurrentUser):
    b = _load_booking(db, booking_id)
    if b.payment_status != "paid":
        raise HTTPException(status_code=409, detail="Only paid sessions can be refunded")
    if data.amount_inr > b.amount_paid_inr:
        raise HTTPException(status_code=422, detail="Refund is more than was paid")
    if b.payout_status == "paid":
        raise HTTPException(status_code=409, detail="The mentor has already been paid for this session")
    b.refunded_inr, b.refunded_on = data.amount_inr, data.refunded_on
    b.payment_status = "refunded"
    b.mentor_payout_inr = ZERO
    if b.status != "completed":
        b.status = "cancelled"
        _release_slot(b)
    db.commit()
    return booking_out(b, "staff")


@router.post("/bookings/{booking_id}/payout", response_model=BookingOut)
def pay_mentor(booking_id: int, data: PayoutIn, db: DB, _: CurrentUser):
    b = _load_booking(db, booking_id)
    if b.status != "completed" or b.payment_status != "paid":
        raise HTTPException(status_code=409, detail="Pay mentors for completed, paid sessions")
    if b.payout_status == "paid":
        raise HTTPException(status_code=409, detail="Already paid")
    b.payout_status, b.payout_paid_on = "paid", data.paid_on
    db.commit()
    return booking_out(b, "staff")


@router.post("/mentors/{mentor_id}/account", response_model=MentorOut)
def set_mentor_account(mentor_id: int, data: MentorAccountIn, db: DB, _: CurrentUser):
    """Create the mentor's app login, or reset its email and password."""
    mentor = get_or_404(db, Mentor, mentor_id)
    email = data.email.lower()
    clash = db.scalar(select(User).where(User.email == email))
    user = mentor.user
    if clash is not None and clash is not user:
        raise HTTPException(status_code=409, detail="That email is already used by another account")
    if user is None:
        user = User(email=email, full_name=mentor.name, role="mentor", hashed_password=hash_password(data.password))
        db.add(user)
        db.flush()
        mentor.user_id = user.id
    else:
        user.email, user.is_active = email, True
        user.hashed_password = hash_password(data.password)
    db.commit()
    db.refresh(mentor)
    return mentor_out(mentor)


@router.delete("/mentors/{mentor_id}/account", response_model=MentorOut)
def remove_mentor_account(mentor_id: int, db: DB, _: CurrentUser):
    mentor = get_or_404(db, Mentor, mentor_id)
    if mentor.user is not None:
        mentor.user.is_active = False
    db.commit()
    db.refresh(mentor)
    return mentor_out(mentor)
