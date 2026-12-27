"""Clients, engagements (projects / retainers / dedicated contracts) and invoices."""

from datetime import date
from decimal import Decimal

from fastapi import APIRouter, HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from app.api.deps import DB, CurrentUser, columns, get_or_404
from app.constants import EngagementStatus, InvoiceStatus
from app.models import Client, Engagement, Invoice, Payment
from app.schemas import (
    ClientIn,
    ClientOut,
    ClientUpdate,
    EngagementIn,
    EngagementOut,
    EngagementUpdate,
    InvoiceIn,
    InvoiceOut,
    InvoiceUpdate,
    PaymentIn,
)

router = APIRouter(tags=["accounts"])


# ---------- Clients ----------


@router.get("/clients", response_model=list[ClientOut])
def list_clients(db: DB, _: CurrentUser):
    return db.scalars(select(Client).order_by(Client.name)).all()


@router.post("/clients", response_model=ClientOut, status_code=201)
def create_client(data: ClientIn, db: DB, _: CurrentUser):
    client = Client(**columns(data))
    db.add(client)
    db.commit()
    return client


@router.get("/clients/{client_id}", response_model=ClientOut)
def get_client(client_id: int, db: DB, _: CurrentUser):
    return get_or_404(db, Client, client_id)


@router.patch("/clients/{client_id}", response_model=ClientOut)
def update_client(client_id: int, data: ClientUpdate, db: DB, _: CurrentUser):
    client = get_or_404(db, Client, client_id)
    for k, v in columns(data, exclude_unset=True).items():
        setattr(client, k, v)
    db.commit()
    return client


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(client_id: int, db: DB, _: CurrentUser):
    client = get_or_404(db, Client, client_id)
    if db.scalar(select(func.count()).where(Invoice.client_id == client_id)):
        raise HTTPException(status_code=409, detail="Client has invoices and cannot be deleted")
    db.delete(client)
    db.commit()


# ---------- Engagements ----------


def _engagement_out(e: Engagement) -> EngagementOut:
    out = EngagementOut.model_validate(e)
    out.client_name = e.client.name
    return out


@router.get("/engagements", response_model=list[EngagementOut])
def list_engagements(db: DB, _: CurrentUser, client_id: int | None = None,
                     status: EngagementStatus | None = None):
    stmt = select(Engagement).options(joinedload(Engagement.client))
    if client_id:
        stmt = stmt.where(Engagement.client_id == client_id)
    if status:
        stmt = stmt.where(Engagement.status == status.value)
    rows = db.scalars(stmt.order_by(Engagement.created_at.desc())).all()
    return [_engagement_out(e) for e in rows]


@router.post("/engagements", response_model=EngagementOut, status_code=201)
def create_engagement(data: EngagementIn, db: DB, _: CurrentUser):
    get_or_404(db, Client, data.client_id)
    engagement = Engagement(**columns(data))
    db.add(engagement)
    db.commit()
    db.refresh(engagement)
    return _engagement_out(engagement)


@router.patch("/engagements/{engagement_id}", response_model=EngagementOut)
def update_engagement(engagement_id: int, data: EngagementUpdate, db: DB, _: CurrentUser):
    engagement = get_or_404(db, Engagement, engagement_id)
    for k, v in columns(data, exclude_unset=True).items():
        setattr(engagement, k, v)
    db.commit()
    return _engagement_out(engagement)


@router.delete("/engagements/{engagement_id}", status_code=204)
def delete_engagement(engagement_id: int, db: DB, _: CurrentUser):
    db.delete(get_or_404(db, Engagement, engagement_id))
    db.commit()


# ---------- Invoices ----------


def next_invoice_number(db: Session, issue_date: date) -> str:
    prefix = f"ZOTO-{issue_date.year}-"
    last = db.scalar(
        select(Invoice.number).where(Invoice.number.like(f"{prefix}%")).order_by(Invoice.number.desc())
    )
    seq = int(last.removeprefix(prefix)) + 1 if last else 1
    return f"{prefix}{seq:04d}"


def _validate_links(db: Session, client_id: int, engagement_id: int | None) -> None:
    get_or_404(db, Client, client_id)
    if engagement_id is not None:
        engagement = get_or_404(db, Engagement, engagement_id)
        if engagement.client_id != client_id:
            raise HTTPException(status_code=422, detail="Engagement belongs to a different client")


@router.get("/invoices", response_model=list[InvoiceOut])
def list_invoices(db: DB, _: CurrentUser, client_id: int | None = None,
                  status: InvoiceStatus | None = None, year: int | None = None,
                  unpaid_only: bool = False):
    stmt = select(Invoice).options(joinedload(Invoice.client), selectinload(Invoice.payments))
    if client_id:
        stmt = stmt.where(Invoice.client_id == client_id)
    if status:
        stmt = stmt.where(Invoice.status == status.value)
    if unpaid_only:
        stmt = stmt.where(Invoice.status == "sent")
    if year:
        stmt = stmt.where(Invoice.issue_date >= date(year, 1, 1), Invoice.issue_date <= date(year, 12, 31))
    return db.scalars(stmt.order_by(Invoice.issue_date.desc(), Invoice.id.desc())).all()


@router.post("/invoices", response_model=InvoiceOut, status_code=201)
def create_invoice(data: InvoiceIn, db: DB, _: CurrentUser):
    _validate_links(db, data.client_id, data.engagement_id)
    if data.due_date < data.issue_date:
        raise HTTPException(status_code=422, detail="Due date cannot be before issue date")
    if data.status == InvoiceStatus.paid:
        raise HTTPException(status_code=422, detail="Create the invoice, then record a payment")
    if data.currency == "INR":
        data.fx_rate_to_inr = Decimal("1")
    # Retry once if two invoices race for the same number.
    for attempt in range(2):
        invoice = Invoice(**columns(data), number=next_invoice_number(db, data.issue_date))
        db.add(invoice)
        try:
            db.commit()
            break
        except IntegrityError:
            db.rollback()
            if attempt:
                raise
    db.refresh(invoice)
    return invoice


@router.get("/invoices/{invoice_id}", response_model=InvoiceOut)
def get_invoice(invoice_id: int, db: DB, _: CurrentUser):
    return get_or_404(db, Invoice, invoice_id)


@router.patch("/invoices/{invoice_id}", response_model=InvoiceOut)
def update_invoice(invoice_id: int, data: InvoiceUpdate, db: DB, _: CurrentUser):
    invoice = get_or_404(db, Invoice, invoice_id)
    values = columns(data, exclude_unset=True)
    if values.get("status") == "paid" and invoice.balance > 0:
        raise HTTPException(status_code=422, detail="Record a payment to mark the invoice paid")
    if "engagement_id" in values:
        _validate_links(db, invoice.client_id, values["engagement_id"])
    for k, v in values.items():
        setattr(invoice, k, v)
    if invoice.currency == "INR":
        invoice.fx_rate_to_inr = Decimal("1")
    if invoice.due_date < invoice.issue_date:
        raise HTTPException(status_code=422, detail="Due date cannot be before issue date")
    db.commit()
    return invoice


@router.post("/invoices/{invoice_id}/payments", response_model=InvoiceOut)
def record_payment(invoice_id: int, data: PaymentIn, db: DB, _: CurrentUser):
    invoice = get_or_404(db, Invoice, invoice_id)
    if invoice.status in ("void", "draft"):
        raise HTTPException(status_code=422, detail=f"Cannot record payment on a {invoice.status} invoice")
    if data.amount > invoice.balance:
        raise HTTPException(status_code=422, detail=f"Payment exceeds balance of {invoice.balance}")
    paid_date = data.paid_date or date.today()
    invoice.payments.append(Payment(
        amount=data.amount, paid_date=paid_date, method=data.method, reference=data.reference,
    ))
    invoice.amount_paid += data.amount
    invoice.paid_date = paid_date
    if invoice.balance == 0:
        invoice.status = "paid"
    db.commit()
    return invoice


@router.delete("/invoices/{invoice_id}", status_code=204)
def delete_invoice(invoice_id: int, db: DB, _: CurrentUser):
    invoice = get_or_404(db, Invoice, invoice_id)
    if invoice.status != "draft":
        raise HTTPException(status_code=409, detail="Only draft invoices can be deleted; void it instead")
    db.delete(invoice)
    db.commit()
