from datetime import date

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import DB, CurrentUser, columns, get_or_404
from app.constants import STAGE_LABELS, LeadStage, ServiceType
from app.models import Client, Engagement, Lead, LeadActivity, User
from app.schemas import (
    ActivityIn,
    ActivityOut,
    ConvertLeadIn,
    LeadCreate,
    LeadDetail,
    LeadOut,
    LeadPage,
    LeadUpdate,
)

router = APIRouter(prefix="/leads", tags=["leads"])


def _activity_out(a: LeadActivity) -> ActivityOut:
    out = ActivityOut.model_validate(a)
    out.created_by_name = a.created_by.full_name if a.created_by else None
    return out


def _detail(lead: Lead) -> LeadDetail:
    detail = LeadDetail.model_validate(lead, from_attributes=True)
    detail.activities = [_activity_out(a) for a in lead.activities]
    return detail


def _load(db: Session, lead_id: int) -> Lead:
    lead = db.scalar(
        select(Lead)
        .where(Lead.id == lead_id)
        .options(selectinload(Lead.activities).selectinload(LeadActivity.created_by))
        .execution_options(populate_existing=True)
    )
    if lead is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


def change_stage(db: Session, lead: Lead, new_stage: str, user: User | None, note: str = "") -> None:
    if lead.stage == new_stage:
        return
    body = f"Stage: {STAGE_LABELS[LeadStage(lead.stage)]} → {STAGE_LABELS[LeadStage(new_stage)]}"
    if note:
        body += f". {note}"
    db.add(LeadActivity(
        lead_id=lead.id, kind="stage_change", body=body,
        from_stage=lead.stage, to_stage=new_stage, created_by_id=user.id if user else None,
    ))
    lead.stage = new_stage


@router.get("", response_model=LeadPage)
def list_leads(
    db: DB,
    _: CurrentUser,
    stage: LeadStage | None = None,
    service: ServiceType | None = None,
    q: str | None = Query(default=None, max_length=100),
    open_only: bool = False,
    follow_up_due: bool = False,
    limit: int = Query(default=50, le=200),
    offset: int = 0,
):
    stmt = select(Lead)
    if stage:
        stmt = stmt.where(Lead.stage == stage.value)
    if open_only:
        stmt = stmt.where(Lead.stage.not_in(["won", "lost"]))
    if service:
        stmt = stmt.where(Lead.service == service.value)
    if follow_up_due:
        stmt = stmt.where(Lead.follow_up_date <= date.today(), Lead.stage.not_in(["won", "lost"]))
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(
            func.lower(Lead.name).like(like),
            func.lower(Lead.company).like(like),
            func.lower(Lead.email).like(like),
        ))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    items = db.scalars(stmt.order_by(Lead.created_at.desc(), Lead.id.desc()).limit(limit).offset(offset)).all()
    return LeadPage(items=[LeadOut.model_validate(i) for i in items], total=total)


@router.post("", response_model=LeadDetail, status_code=201)
def create_lead(data: LeadCreate, db: DB, user: CurrentUser):
    """Add a lead manually, e.g. from LinkedIn outreach or a referral."""
    values = columns(data)
    values["email"] = values["email"].lower()
    lead = Lead(**values, owner_id=user.id, wants_consultation=False)
    db.add(lead)
    db.flush()
    db.add(LeadActivity(lead_id=lead.id, kind="note", body=f"Lead added by {user.full_name}.",
                        to_stage=lead.stage, created_by_id=user.id))
    db.commit()
    return _detail(_load(db, lead.id))


@router.get("/{lead_id}", response_model=LeadDetail)
def get_lead(lead_id: int, db: DB, _: CurrentUser):
    return _detail(_load(db, lead_id))


@router.patch("/{lead_id}", response_model=LeadDetail)
def update_lead(lead_id: int, data: LeadUpdate, db: DB, user: CurrentUser):
    lead = get_or_404(db, Lead, lead_id)
    values = columns(data, exclude_unset=True)
    new_stage = values.pop("stage", None)
    if "email" in values and values["email"]:
        values["email"] = values["email"].lower()
    for k, v in values.items():
        setattr(lead, k, v)
    if new_stage:
        change_stage(db, lead, new_stage, user, values.get("lost_reason") or "")
    db.commit()
    return _detail(_load(db, lead_id))


@router.delete("/{lead_id}", status_code=204)
def delete_lead(lead_id: int, db: DB, _: CurrentUser):
    db.delete(get_or_404(db, Lead, lead_id))
    db.commit()


@router.post("/{lead_id}/activities", response_model=ActivityOut, status_code=201)
def add_activity(lead_id: int, data: ActivityIn, db: DB, user: CurrentUser):
    lead = get_or_404(db, Lead, lead_id)
    if data.kind.value == "stage_change":
        raise HTTPException(status_code=422, detail="Change the stage by updating the lead")
    activity = LeadActivity(lead_id=lead.id, kind=data.kind.value, body=data.body, created_by_id=user.id)
    db.add(activity)
    # Any logged touch on a brand-new lead means it has been contacted.
    if lead.stage == "new" and data.kind.value in ("call", "email", "meeting"):
        change_stage(db, lead, "contacted", user)
    db.commit()
    db.refresh(activity)
    return _activity_out(activity)


@router.post("/{lead_id}/convert", response_model=LeadDetail)
def convert_lead(lead_id: int, data: ConvertLeadIn, db: DB, user: CurrentUser):
    """Mark a lead as won, create the client and, optionally, the first engagement."""
    lead = get_or_404(db, Lead, lead_id)
    if lead.client_id:
        raise HTTPException(status_code=409, detail="Lead is already converted")
    if data.engagement_type and not data.engagement_title:
        raise HTTPException(status_code=422, detail="engagement_title is required with engagement_type")

    client = Client(
        name=data.client_name or lead.company or lead.name,
        contact_name=lead.name,
        email=lead.email,
        phone=lead.phone,
        country=lead.country,
        billing_currency=data.billing_currency,
    )
    db.add(client)
    db.flush()
    lead.client_id = client.id
    if data.engagement_type:
        db.add(Engagement(
            client_id=client.id,
            title=data.engagement_title,
            type=data.engagement_type.value,
            status="active",
            contract_value_inr=data.contract_value_inr,
            monthly_value_inr=data.monthly_value_inr,
            start_date=data.start_date or date.today(),
            description=lead.project_description,
        ))
        if data.contract_value_inr and not lead.estimated_value_inr:
            lead.estimated_value_inr = data.contract_value_inr
    change_stage(db, lead, "won", user, f"Client #{client.id} created.")
    db.commit()
    return _detail(_load(db, lead_id))
