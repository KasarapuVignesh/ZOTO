"""Unauthenticated endpoints used by the public website and the mobile app."""

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from sqlalchemy import select

from app.api.deps import DB
from app.constants import (
    BUDGET_RANGES,
    COUNTRIES,
    DEDICATED_ROLES,
    SERVICE_LABELS,
    STUDENT_INTERESTS,
    STUDENT_YEARS,
    TIMELINES,
)
from app.core.config import get_settings
from app.models import JobOpening, Lead, LeadActivity, PortfolioItem, Testimonial
from app.schemas import EnquiryAck, EnquiryIn, JobOut, PortfolioOut, TestimonialOut
from app.services.notify import new_lead_message, send_email
from app.services.rate_limit import enquiry_limiter

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/options")
def options():
    """Dropdown values for the enquiry form, shared by web and mobile."""
    return {
        "services": [{"value": k.value, "label": v} for k, v in SERVICE_LABELS.items()],
        "budget_ranges": BUDGET_RANGES,
        "timelines": TIMELINES,
        "roles": DEDICATED_ROLES,
        "countries": COUNTRIES,
        "student_years": STUDENT_YEARS,
        "student_interests": STUDENT_INTERESTS,
    }


@router.post("/enquiries", response_model=EnquiryAck, status_code=201)
def create_enquiry(data: EnquiryIn, request: Request, background: BackgroundTasks, db: DB):
    if data.website:
        # Bot filled the honeypot. Pretend success so it does not retry.
        return EnquiryAck(reference="ZT-0", message="Thanks! We'll be in touch.")

    settings = get_settings()
    ip = request.client.host if request.client else "unknown"
    if not enquiry_limiter.allow(ip, settings.enquiry_rate_limit_per_hour):
        raise HTTPException(status_code=429, detail="Too many enquiries. Please email us directly.")

    lead = Lead(**data.model_dump(exclude={"website"}, mode="json"), stage="new")
    lead.email = lead.email.lower()
    db.add(lead)
    db.flush()
    db.add(LeadActivity(lead_id=lead.id, kind="note", body=f"Enquiry received via {lead.source}.",
                        to_stage="new"))
    db.commit()

    if settings.notify_email:
        subject, body = new_lead_message(
            lead.id, lead.name, lead.company, lead.email, lead.service,
            lead.budget_range, lead.timeline, lead.project_description,
        )
        background.add_task(send_email, settings.notify_email, subject, body)

    return EnquiryAck(
        reference=f"ZT-{lead.id:04d}",
        message="Thank you! A ZOTO engineer will reply within one business day"
        + (" to schedule your consultation." if lead.wants_consultation else "."),
    )


@router.get("/portfolio", response_model=list[PortfolioOut])
def portfolio(db: DB):
    return db.scalars(
        select(PortfolioItem)
        .where(PortfolioItem.is_published.is_(True))
        .order_by(PortfolioItem.sort_order, PortfolioItem.id)
    ).all()


@router.get("/portfolio/{slug}", response_model=PortfolioOut)
def portfolio_item(slug: str, db: DB):
    item = db.scalar(
        select(PortfolioItem).where(PortfolioItem.slug == slug, PortfolioItem.is_published.is_(True))
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return item


@router.get("/testimonials", response_model=list[TestimonialOut])
def testimonials(db: DB):
    return db.scalars(
        select(Testimonial).where(Testimonial.is_published.is_(True)).order_by(Testimonial.id.desc())
    ).all()


@router.get("/jobs", response_model=list[JobOut])
def jobs(db: DB):
    return db.scalars(
        select(JobOpening).where(JobOpening.is_open.is_(True)).order_by(JobOpening.id.desc())
    ).all()
