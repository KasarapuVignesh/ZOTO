"""Revenue and pipeline metrics against the yearly target (₹50 lakh for 2027).

Keeps invoiced revenue, collected cash and pipeline value separate, as the plan
asks: "Do not confuse signed contract value, invoiced revenue, collected cash and profit."
"""

import calendar
from collections import defaultdict
from datetime import UTC, date, datetime
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.constants import (
    DEFAULT_TARGETS,
    ENGAGEMENT_STREAM,
    MONTHLY_FUNNEL_TARGETS,
    MONTHLY_MENTORSHIP_TARGETS,
    MONTHLY_STUDENT_TARGETS,
    MONTHLY_TARGET_WEIGHTS,
    SEAT_STATUSES,
    OPEN_STAGES,
    RECURRING_ENGAGEMENTS,
    STAGE_PROBABILITY,
    EngagementType,
    LeadStage,
    RevenueStream,
)
from app.models import (
    Batch,
    Booking,
    Mentor,
    User,
    Engagement,
    Enrolment,
    Invoice,
    Lead,
    LeadActivity,
    Payment,
    RevenueTarget,
    StudentPayment,
)
from app.schemas import (
    Dashboard,
    FunnelMonth,
    MentorshipKpis,
    MonthPoint,
    StreamProgress,
    StudentKpis,
    TargetsOut,
)

ZERO = Decimal("0")


def get_targets(db: Session, year: int) -> TargetsOut:
    rows = db.scalars(select(RevenueTarget).where(RevenueTarget.year == year)).all()
    values = {s.value: Decimal(v) for s, v in DEFAULT_TARGETS.items()}
    values.update({r.stream: r.target_inr for r in rows})
    return TargetsOut(year=year, total=sum(values.values(), ZERO), **values)


def _stream(invoice: Invoice) -> str:
    if invoice.engagement is None:
        return RevenueStream.projects.value
    return ENGAGEMENT_STREAM[EngagementType(invoice.engagement.type)].value


def plan_fraction(months_completed: int) -> float:
    """Share of the yearly target planned to be invoiced after N full months."""
    return sum(MONTHLY_TARGET_WEIGHTS[:months_completed]) / sum(MONTHLY_TARGET_WEIGHTS)


def _month_start(d: date) -> datetime:
    return datetime(d.year, d.month, 1, tzinfo=UTC)


def _next_month_start(d: date) -> datetime:
    return datetime(d.year + (d.month == 12), d.month % 12 + 1, 1, tzinfo=UTC)


def build_dashboard(db: Session, year: int, today: date | None = None) -> Dashboard:
    today = today or date.today()
    targets = get_targets(db, year)
    target_total = targets.total
    stream_targets = {
        RevenueStream.projects.value: targets.projects,
        RevenueStream.dedicated.value: targets.dedicated,
        RevenueStream.programmes.value: targets.programmes,
    }

    # Revenue invoiced in the year (recognised by issue date).
    year_invoices = db.scalars(
        select(Invoice)
        .options(joinedload(Invoice.engagement))
        .where(
            Invoice.issue_date >= date(year, 1, 1),
            Invoice.issue_date <= date(year, 12, 31),
            Invoice.status.in_(["sent", "paid"]),
        )
    ).all()

    # Cash collected in the year (recognised by payment date).
    year_payments = db.scalars(
        select(Payment)
        .options(joinedload(Payment.invoice).joinedload(Invoice.engagement))
        .where(Payment.paid_date >= date(year, 1, 1), Payment.paid_date <= date(year, 12, 31))
    ).all()

    invoiced_by_month: dict[int, Decimal] = defaultdict(lambda: ZERO)
    collected_by_month: dict[int, Decimal] = defaultdict(lambda: ZERO)
    stream_invoiced: dict[str, Decimal] = defaultdict(lambda: ZERO)
    stream_collected: dict[str, Decimal] = defaultdict(lambda: ZERO)

    for inv in year_invoices:
        invoiced_by_month[inv.issue_date.month] += inv.amount_inr
        stream_invoiced[_stream(inv)] += inv.amount_inr
    for pay in year_payments:
        if pay.invoice.status == "void":
            continue
        collected_by_month[pay.paid_date.month] += pay.amount_inr
        stream_collected[_stream(pay.invoice)] += pay.amount_inr

    # Student programme fees are paid upfront, so they count as invoiced and collected
    # on the date received (refunds reduce both).
    programmes = RevenueStream.programmes.value
    for sp in db.scalars(
        select(StudentPayment).where(
            StudentPayment.paid_date >= date(year, 1, 1), StudentPayment.paid_date <= date(year, 12, 31)
        )
    ).all():
        signed = sp.amount_inr if sp.kind == "payment" else -sp.amount_inr
        invoiced_by_month[sp.paid_date.month] += signed
        collected_by_month[sp.paid_date.month] += signed
        stream_invoiced[programmes] += signed
        stream_collected[programmes] += signed

    # Mentorship sessions (mobile app) are prepaid too: count the payment on its date, the refund on its date.
    for b in db.scalars(
        select(Booking).where(
            ((Booking.paid_on >= date(year, 1, 1)) & (Booking.paid_on <= date(year, 12, 31)))
            | ((Booking.refunded_on >= date(year, 1, 1)) & (Booking.refunded_on <= date(year, 12, 31)))
        )
    ).all():
        moves = []
        if b.paid_on and b.paid_on.year == year:
            moves.append((b.paid_on.month, b.amount_paid_inr))
        if b.refunded_on and b.refunded_on.year == year:
            moves.append((b.refunded_on.month, -b.refunded_inr))
        for month, amount in moves:
            invoiced_by_month[month] += amount
            collected_by_month[month] += amount
            stream_invoiced[programmes] += amount
            stream_collected[programmes] += amount

    invoiced = sum(invoiced_by_month.values(), ZERO)
    collected = sum(collected_by_month.values(), ZERO)

    # Receivables across all years.
    open_invoices = db.scalars(select(Invoice).where(Invoice.status == "sent")).all()
    outstanding = sum(((i.amount - i.amount_paid) * i.fx_rate_to_inr for i in open_invoices), ZERO)
    overdue = sum(
        ((i.amount - i.amount_paid) * i.fx_rate_to_inr for i in open_invoices if i.due_date < today), ZERO
    )

    # Where should we be by now, on the ramped plan?
    if year < today.year:
        elapsed_fraction, months_left = 1.0, 0
    elif year > today.year:
        elapsed_fraction, months_left = 0.0, 12
    else:
        month_progress = today.day / calendar.monthrange(year, today.month)[1]
        elapsed_fraction = plan_fraction(today.month - 1) + (
            plan_fraction(today.month) - plan_fraction(today.month - 1)
        ) * month_progress
        months_left = 12 - today.month + 1
    remaining = max(target_total - invoiced, ZERO)
    run_rate = float(remaining / months_left) if months_left else 0.0

    months: list[MonthPoint] = []
    cumulative = ZERO
    for m in range(1, 13):
        cumulative += invoiced_by_month[m]
        months.append(MonthPoint(
            month=m,
            invoiced=float(invoiced_by_month[m]),
            collected=float(collected_by_month[m]),
            cumulative_invoiced=float(cumulative),
            cumulative_target=round(float(target_total) * plan_fraction(m), 2),
        ))

    # Recurring revenue: the engine for the dedicated-team half of the target.
    active_recurring = db.scalars(
        select(Engagement).where(
            Engagement.status == "active",
            Engagement.type.in_([t.value for t in RECURRING_ENGAGEMENTS]),
        )
    ).all()
    mrr = sum((e.monthly_value_inr or ZERO for e in active_recurring), ZERO)
    costed = [e for e in active_recurring if e.monthly_cost_inr is not None and e.monthly_value_inr]
    costed_value = sum((e.monthly_value_inr for e in costed), ZERO)
    mrr_margin = (
        float((costed_value - sum((e.monthly_cost_inr for e in costed), ZERO)) / costed_value)
        if costed_value else None
    )

    # Pipeline.
    stage_counts = dict(db.execute(select(Lead.stage, func.count()).group_by(Lead.stage)).all())
    pipeline_by_stage = {s.value: stage_counts.get(s.value, 0) for s in LeadStage}
    open_leads = db.execute(
        select(Lead.stage, Lead.estimated_value_inr).where(Lead.stage.in_([s.value for s in OPEN_STAGES]))
    ).all()
    pipeline_value = sum((v or ZERO for _, v in open_leads), ZERO)
    weighted = sum(
        ((v or ZERO) * Decimal(str(STAGE_PROBABILITY[LeadStage(s)])) for s, v in open_leads), ZERO
    )
    won, lost = pipeline_by_stage["won"], pipeline_by_stage["lost"]
    win_rate = won / (won + lost) if won + lost else None

    # This month's funnel against the plan's KPI targets.
    start, end = _month_start(today), _next_month_start(today)

    def moved_to(stage: str) -> int:
        return db.scalar(
            select(func.count(func.distinct(LeadActivity.lead_id))).where(
                LeadActivity.to_stage == stage,
                LeadActivity.created_at >= start,
                LeadActivity.created_at < end,
            )
        ) or 0

    funnel = FunnelMonth(
        leads=db.scalar(select(func.count()).where(Lead.created_at >= start, Lead.created_at < end)) or 0,
        meetings=moved_to("meeting_scheduled"),
        proposals=moved_to("proposal_sent"),
        won=moved_to("won"),
        targets=MONTHLY_FUNNEL_TARGETS,
    )

    follow_ups_due = db.scalar(
        select(func.count()).where(
            Lead.follow_up_date <= today, Lead.stage.in_([s.value for s in OPEN_STAGES])
        )
    ) or 0
    active_clients = db.scalar(
        select(func.count(func.distinct(Engagement.client_id))).where(Engagement.status == "active")
    ) or 0

    return Dashboard(
        year=year,
        target_total=float(target_total),
        invoiced=float(invoiced),
        collected=float(collected),
        outstanding=float(outstanding),
        overdue=float(overdue),
        progress_pct=round(float(invoiced / target_total * 100), 1) if target_total else 0.0,
        expected_pct_by_today=round(elapsed_fraction * 100, 1),
        required_monthly_run_rate=round(run_rate, 2),
        mrr=float(mrr),
        mrr_gross_margin=round(mrr_margin, 3) if mrr_margin is not None else None,
        streams=[
            StreamProgress(
                stream=s,
                target=float(stream_targets[s]),
                invoiced=float(stream_invoiced[s]),
                collected=float(stream_collected[s]),
            )
            for s in stream_targets
        ],
        months=months,
        pipeline_by_stage=pipeline_by_stage,
        pipeline_value=float(pipeline_value),
        weighted_pipeline_value=round(float(weighted), 2),
        win_rate=round(win_rate, 3) if win_rate is not None else None,
        funnel_this_month=funnel,
        follow_ups_due=follow_ups_due,
        active_clients=active_clients,
        new_leads_unanswered=pipeline_by_stage["new"],
        students=student_kpis(db, today, start, end),
        mentorship=mentorship_kpis(db, start, end),
    )


def student_kpis(db: Session, today: date, start: datetime, end: datetime) -> StudentKpis:
    month_first, month_next = start.date(), end.date()
    applications = db.scalar(
        select(func.count()).where(Enrolment.created_at >= start, Enrolment.created_at < end)
    ) or 0
    paid_this_month = db.scalar(
        select(func.count(func.distinct(StudentPayment.enrolment_id))).where(
            StudentPayment.kind == "payment",
            StudentPayment.paid_date >= month_first,
            StudentPayment.paid_date < month_next,
        )
    ) or 0
    by_status = dict(db.execute(select(Enrolment.status, func.count()).group_by(Enrolment.status)).all())
    done, dropped = by_status.get("completed", 0), by_status.get("dropped", 0)
    avg_feedback = db.scalar(select(func.avg(Enrolment.feedback_rating)).where(Enrolment.feedback_rating.is_not(None)))

    next_batch = db.scalar(
        select(Batch)
        .options(joinedload(Batch.programme))
        .where(Batch.status == "open", Batch.start_date >= today)
        .order_by(Batch.start_date)
    )
    next_info = None
    if next_batch:
        taken = db.scalar(
            select(func.count()).where(Enrolment.batch_id == next_batch.id, Enrolment.status.in_(SEAT_STATUSES))
        ) or 0
        next_info = {
            "id": next_batch.id,
            "name": next_batch.name,
            "programme": next_batch.programme.name,
            "start_date": next_batch.start_date.isoformat(),
            "capacity": next_batch.capacity,
            "seats_taken": taken,
        }

    return StudentKpis(
        applications_this_month=applications,
        paid_enrolments_this_month=paid_this_month,
        targets=MONTHLY_STUDENT_TARGETS,
        awaiting_review=by_status.get("applied", 0),
        awaiting_payment=by_status.get("confirmed", 0),
        active_students=by_status.get("enrolled", 0),
        completion_rate=round(done / (done + dropped), 3) if done + dropped else None,
        avg_feedback=round(float(avg_feedback), 2) if avg_feedback is not None else None,
        next_batch=next_info,
    )


def mentorship_kpis(db: Session, start: datetime, end: datetime) -> MentorshipKpis:
    month_first, month_next = start.date(), end.date()
    by_status = dict(db.execute(select(Booking.status, func.count()).group_by(Booking.status)).all())
    revenue = db.scalar(
        select(func.coalesce(func.sum(Booking.amount_paid_inr), 0)).where(
            Booking.paid_on >= month_first, Booking.paid_on < month_next
        )
    ) or ZERO
    refunds = db.scalar(
        select(func.coalesce(func.sum(Booking.refunded_inr), 0)).where(
            Booking.refunded_on >= month_first, Booking.refunded_on < month_next
        )
    ) or ZERO
    payouts_due = db.scalar(
        select(func.coalesce(func.sum(Booking.mentor_payout_inr), 0)).where(
            Booking.status == "completed", Booking.payment_status == "paid", Booking.payout_status == "pending"
        )
    ) or ZERO
    awaiting_payment = db.scalar(
        select(func.count()).where(Booking.status == "accepted", Booking.payment_status == "unpaid")
    ) or 0
    return MentorshipKpis(
        requests_this_month=db.scalar(
            select(func.count()).where(Booking.created_at >= start, Booking.created_at < end)
        ) or 0,
        completed_this_month=db.scalar(
            select(func.count()).where(
                Booking.status == "completed", Booking.scheduled_at >= start, Booking.scheduled_at < end
            )
        ) or 0,
        target_sessions=MONTHLY_MENTORSHIP_TARGETS["sessions"],
        awaiting_mentor=by_status.get("requested", 0),
        awaiting_payment=awaiting_payment,
        upcoming=by_status.get("confirmed", 0),
        revenue_this_month=float(Decimal(revenue) - Decimal(refunds)),
        payouts_due=float(payouts_due),
        students_registered=db.scalar(
            select(func.count()).where(User.role == "student", User.is_active.is_(True))
        ) or 0,
        mentors_bookable=db.scalar(
            select(func.count()).where(
                Mentor.is_public.is_(True), Mentor.is_active.is_(True), Mentor.accepting_bookings.is_(True)
            )
        ) or 0,
    )
