from datetime import UTC, date, datetime
from decimal import Decimal

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

Money = Numeric(14, 2)


def utcnow() -> datetime:
    return datetime.now(UTC)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )


class User(TimestampMixin, Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120))
    hashed_password: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default="admin")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    phone: Mapped[str | None] = mapped_column(String(40))

    student_profile: Mapped["StudentProfile | None"] = relationship(
        back_populates="user", cascade="all, delete-orphan", uselist=False
    )
    mentor: Mapped["Mentor | None"] = relationship(back_populates="user", uselist=False)


class StudentProfile(Base):
    """Profile of a student who signed up in the mobile app."""

    __tablename__ = "student_profiles"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    college: Mapped[str] = mapped_column(String(200))
    course: Mapped[str] = mapped_column(String(120))
    year_of_study: Mapped[str] = mapped_column(String(60))
    interests: Mapped[list[str]] = mapped_column(JSON, default=list)
    skill_level: Mapped[str] = mapped_column(String(20), default="beginner")
    github_url: Mapped[str | None] = mapped_column(String(300))
    linkedin_url: Mapped[str | None] = mapped_column(String(300))
    goals: Mapped[str | None] = mapped_column(Text)

    user: Mapped[User] = relationship(back_populates="student_profile")


class Lead(TimestampMixin, Base):
    __tablename__ = "leads"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    company: Mapped[str | None] = mapped_column(String(160))
    email: Mapped[str] = mapped_column(String(255), index=True)
    phone: Mapped[str | None] = mapped_column(String(40))
    country: Mapped[str | None] = mapped_column(String(80))
    service: Mapped[str] = mapped_column(String(40), index=True)
    roles_needed: Mapped[list[str]] = mapped_column(JSON, default=list)
    team_size: Mapped[int | None] = mapped_column(Integer)
    project_description: Mapped[str] = mapped_column(Text)
    budget_range: Mapped[str | None] = mapped_column(String(80))
    timeline: Mapped[str | None] = mapped_column(String(80))
    wants_consultation: Mapped[bool] = mapped_column(Boolean, default=True)
    preferred_meeting_time: Mapped[str | None] = mapped_column(String(120))

    source: Mapped[str] = mapped_column(String(30), default="website", index=True)
    utm_source: Mapped[str | None] = mapped_column(String(120))
    utm_campaign: Mapped[str | None] = mapped_column(String(120))

    stage: Mapped[str] = mapped_column(String(30), default="new", index=True)
    estimated_value_inr: Mapped[Decimal | None] = mapped_column(Money)
    follow_up_date: Mapped[date | None] = mapped_column(Date, index=True)
    lost_reason: Mapped[str | None] = mapped_column(String(255))
    owner_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    client_id: Mapped[int | None] = mapped_column(ForeignKey("clients.id", ondelete="SET NULL"))

    owner: Mapped[User | None] = relationship()
    activities: Mapped[list["LeadActivity"]] = relationship(
        back_populates="lead", cascade="all, delete-orphan", order_by="LeadActivity.created_at.desc()"
    )


class LeadActivity(Base):
    __tablename__ = "lead_activities"

    id: Mapped[int] = mapped_column(primary_key=True)
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(20))
    body: Mapped[str] = mapped_column(Text, default="")
    from_stage: Mapped[str | None] = mapped_column(String(30))
    to_stage: Mapped[str | None] = mapped_column(String(30), index=True)
    created_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)

    lead: Mapped[Lead] = relationship(back_populates="activities")
    created_by: Mapped[User | None] = relationship()


class Client(TimestampMixin, Base):
    __tablename__ = "clients"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(160))
    contact_name: Mapped[str | None] = mapped_column(String(120))
    email: Mapped[str | None] = mapped_column(String(255))
    phone: Mapped[str | None] = mapped_column(String(40))
    country: Mapped[str | None] = mapped_column(String(80))
    billing_currency: Mapped[str] = mapped_column(String(3), default="INR")
    notes: Mapped[str | None] = mapped_column(Text)

    engagements: Mapped[list["Engagement"]] = relationship(back_populates="client")


class Engagement(TimestampMixin, Base):
    """A signed piece of work: a project, a retainer or a dedicated-team contract."""

    __tablename__ = "engagements"

    id: Mapped[int] = mapped_column(primary_key=True)
    client_id: Mapped[int] = mapped_column(ForeignKey("clients.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    type: Mapped[str] = mapped_column(String(30))
    status: Mapped[str] = mapped_column(String(20), default="active")
    description: Mapped[str | None] = mapped_column(Text)
    contract_value_inr: Mapped[Decimal | None] = mapped_column(Money)
    monthly_value_inr: Mapped[Decimal | None] = mapped_column(Money)
    monthly_cost_inr: Mapped[Decimal | None] = mapped_column(Money)
    start_date: Mapped[date | None] = mapped_column(Date)
    end_date: Mapped[date | None] = mapped_column(Date)

    client: Mapped[Client] = relationship(back_populates="engagements")


class Invoice(TimestampMixin, Base):
    __tablename__ = "invoices"

    id: Mapped[int] = mapped_column(primary_key=True)
    number: Mapped[str] = mapped_column(String(40), unique=True)
    client_id: Mapped[int] = mapped_column(ForeignKey("clients.id", ondelete="RESTRICT"), index=True)
    engagement_id: Mapped[int | None] = mapped_column(
        ForeignKey("engagements.id", ondelete="SET NULL"), index=True
    )
    issue_date: Mapped[date] = mapped_column(Date, index=True)
    due_date: Mapped[date] = mapped_column(Date)
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    fx_rate_to_inr: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=Decimal("1"))
    amount: Mapped[Decimal] = mapped_column(Money)
    amount_paid: Mapped[Decimal] = mapped_column(Money, default=Decimal("0"))
    paid_date: Mapped[date | None] = mapped_column(Date)
    status: Mapped[str] = mapped_column(String(20), default="draft", index=True)
    description: Mapped[str | None] = mapped_column(Text)

    client: Mapped[Client] = relationship()
    engagement: Mapped[Engagement | None] = relationship()
    payments: Mapped[list["Payment"]] = relationship(
        back_populates="invoice", cascade="all, delete-orphan", order_by="Payment.paid_date"
    )

    @property
    def amount_inr(self) -> Decimal:
        return (self.amount * self.fx_rate_to_inr).quantize(Decimal("0.01"))

    @property
    def paid_inr(self) -> Decimal:
        return (self.amount_paid * self.fx_rate_to_inr).quantize(Decimal("0.01"))

    @property
    def balance(self) -> Decimal:
        return self.amount - self.amount_paid

    @property
    def is_overdue(self) -> bool:
        return self.status == "sent" and self.balance > 0 and self.due_date < date.today()

    @property
    def client_name(self) -> str:
        return self.client.name if self.client else ""


class Payment(Base):
    """Cash received against an invoice. Collected revenue is reported by paid_date."""

    __tablename__ = "payments"

    id: Mapped[int] = mapped_column(primary_key=True)
    invoice_id: Mapped[int] = mapped_column(ForeignKey("invoices.id", ondelete="CASCADE"), index=True)
    amount: Mapped[Decimal] = mapped_column(Money)
    paid_date: Mapped[date] = mapped_column(Date, index=True)
    method: Mapped[str | None] = mapped_column(String(40))
    reference: Mapped[str | None] = mapped_column(String(120))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    invoice: Mapped[Invoice] = relationship(back_populates="payments")

    @property
    def amount_inr(self) -> Decimal:
        return (self.amount * self.invoice.fx_rate_to_inr).quantize(Decimal("0.01"))


class PortfolioItem(TimestampMixin, Base):
    __tablename__ = "portfolio_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True)
    title: Mapped[str] = mapped_column(String(200))
    summary: Mapped[str] = mapped_column(String(400))
    description: Mapped[str] = mapped_column(Text, default="")
    industry: Mapped[str | None] = mapped_column(String(80))
    technologies: Mapped[list[str]] = mapped_column(JSON, default=list)
    outcomes: Mapped[list[str]] = mapped_column(JSON, default=list)
    image_url: Mapped[str | None] = mapped_column(String(500))
    live_url: Mapped[str | None] = mapped_column(String(500))
    # Plan v2: clearly distinguish client work, demonstration projects and student projects.
    kind: Mapped[str] = mapped_column(String(20), default="demo")
    is_published: Mapped[bool] = mapped_column(Boolean, default=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class Testimonial(TimestampMixin, Base):
    __tablename__ = "testimonials"

    id: Mapped[int] = mapped_column(primary_key=True)
    author_name: Mapped[str] = mapped_column(String(120))
    author_role: Mapped[str | None] = mapped_column(String(120))
    company: Mapped[str | None] = mapped_column(String(160))
    quote: Mapped[str] = mapped_column(Text)
    is_published: Mapped[bool] = mapped_column(Boolean, default=False)


class JobOpening(TimestampMixin, Base):
    __tablename__ = "job_openings"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(160))
    location: Mapped[str] = mapped_column(String(120), default="Remote (India)")
    employment_type: Mapped[str] = mapped_column(String(60), default="Contract")
    description: Mapped[str] = mapped_column(Text)
    is_open: Mapped[bool] = mapped_column(Boolean, default=True)


class RevenueTarget(Base):
    __tablename__ = "revenue_targets"
    __table_args__ = (UniqueConstraint("year", "stream"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    year: Mapped[int] = mapped_column(Integer)
    stream: Mapped[str] = mapped_column(String(20))
    target_inr: Mapped[Decimal] = mapped_column(Money)


# ---------- Industry Experience Programmes ----------
# Deliberately not an LMS: sessions run on Meet/Zoom and materials live in Drive/Notion.
# This tracks what the business needs: applications, fees, batches, attendance,
# project reviews, mentors and completion.


class Mentor(TimestampMixin, Base):
    __tablename__ = "mentors"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    title: Mapped[str | None] = mapped_column(String(160))
    company: Mapped[str | None] = mapped_column(String(160))
    years_experience: Mapped[int | None] = mapped_column(Integer)
    expertise: Mapped[list[str]] = mapped_column(JSON, default=list)
    bio: Mapped[str] = mapped_column(Text, default="")
    linkedin_url: Mapped[str | None] = mapped_column(String(300))
    photo_url: Mapped[str | None] = mapped_column(String(500))
    email: Mapped[str | None] = mapped_column(String(255))  # internal only
    availability: Mapped[str | None] = mapped_column(String(255))  # internal only
    is_public: Mapped[bool] = mapped_column(Boolean, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    # Mentorship marketplace (mobile app)
    user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), unique=True, index=True
    )  # the mentor's app login
    accepting_bookings: Mapped[bool] = mapped_column(Boolean, default=True)
    # Per-mentor price overrides set by the founder: {"mentoring-session": 799}. Missing = standard price.
    prices: Mapped[dict] = mapped_column(JSON, default=dict)
    payout_pct: Mapped[int] = mapped_column(Integer, default=60)

    user: Mapped[User | None] = relationship(back_populates="mentor")


class Programme(TimestampMixin, Base):
    __tablename__ = "programmes"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True)
    name: Mapped[str] = mapped_column(String(200))
    kind: Mapped[str] = mapped_column(String(30))
    track: Mapped[str] = mapped_column(String(20), default="fullstack")
    price_inr: Mapped[Decimal] = mapped_column(Money)
    duration_label: Mapped[str] = mapped_column(String(60))
    summary: Mapped[str] = mapped_column(String(400))
    description: Mapped[str] = mapped_column(Text, default="")
    # [{"title": "Week 1 — ...", "items": ["...", "..."]}]
    syllabus: Mapped[list[dict]] = mapped_column(JSON, default=list)
    technologies: Mapped[list[str]] = mapped_column(JSON, default=list)
    includes: Mapped[list[str]] = mapped_column(JSON, default=list)
    payment_link: Mapped[str | None] = mapped_column(String(500))  # e.g. a Razorpay payment link
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    batches: Mapped[list["Batch"]] = relationship(back_populates="programme", order_by="Batch.start_date")


class Batch(TimestampMixin, Base):
    __tablename__ = "batches"

    id: Mapped[int] = mapped_column(primary_key=True)
    programme_id: Mapped[int] = mapped_column(ForeignKey("programmes.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(160))
    start_date: Mapped[date] = mapped_column(Date)
    end_date: Mapped[date] = mapped_column(Date)
    capacity: Mapped[int] = mapped_column(Integer, default=20)
    total_sessions: Mapped[int] = mapped_column(Integer, default=0)
    schedule: Mapped[str | None] = mapped_column(String(255))  # e.g. "Mon–Fri, 7–9 pm IST, online"
    session_link: Mapped[str | None] = mapped_column(String(500))  # internal: Meet/Zoom link
    status: Mapped[str] = mapped_column(String(20), default="open", index=True)

    programme: Mapped[Programme] = relationship(back_populates="batches")


class Enrolment(TimestampMixin, Base):
    """A student's application and, once accepted, their enrolment in a programme."""

    __tablename__ = "enrolments"

    id: Mapped[int] = mapped_column(primary_key=True)
    # Student
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), index=True)
    phone: Mapped[str] = mapped_column(String(40))
    college: Mapped[str] = mapped_column(String(200))
    course: Mapped[str] = mapped_column(String(120))
    year_of_study: Mapped[str] = mapped_column(String(60))
    interests: Mapped[list[str]] = mapped_column(JSON, default=list)
    skill_level: Mapped[str] = mapped_column(String(20))
    github_url: Mapped[str | None] = mapped_column(String(300))
    linkedin_url: Mapped[str | None] = mapped_column(String(300))
    motivation: Mapped[str | None] = mapped_column(Text)
    source: Mapped[str] = mapped_column(String(30), default="website")
    utm_source: Mapped[str | None] = mapped_column(String(120))
    utm_campaign: Mapped[str | None] = mapped_column(String(120))
    # Programme
    programme_id: Mapped[int] = mapped_column(ForeignKey("programmes.id", ondelete="RESTRICT"), index=True)
    batch_id: Mapped[int | None] = mapped_column(ForeignKey("batches.id", ondelete="SET NULL"), index=True)
    status: Mapped[str] = mapped_column(String(20), default="applied", index=True)
    # Fees (fee is copied from the programme price so later price changes don't rewrite history)
    fee_inr: Mapped[Decimal] = mapped_column(Money)
    amount_paid_inr: Mapped[Decimal] = mapped_column(Money, default=Decimal("0"))
    # Delivery
    sessions_attended: Mapped[int] = mapped_column(Integer, default=0)
    mentor_id: Mapped[int | None] = mapped_column(ForeignKey("mentors.id", ondelete="SET NULL"), index=True)
    project_title: Mapped[str | None] = mapped_column(String(200))
    project_url: Mapped[str | None] = mapped_column(String(500))
    review_status: Mapped[str] = mapped_column(String(20), default="not_submitted")
    review_score: Mapped[int | None] = mapped_column(Integer)
    review_feedback: Mapped[str | None] = mapped_column(Text)
    resume_reviewed: Mapped[bool] = mapped_column(Boolean, default=False)
    mock_interview_done: Mapped[bool] = mapped_column(Boolean, default=False)
    certificate_no: Mapped[str | None] = mapped_column(String(40), unique=True)
    certificate_issued_on: Mapped[date | None] = mapped_column(Date)
    feedback_rating: Mapped[int | None] = mapped_column(Integer)
    feedback_text: Mapped[str | None] = mapped_column(Text)
    notes: Mapped[str | None] = mapped_column(Text)

    programme: Mapped[Programme] = relationship()
    batch: Mapped[Batch | None] = relationship()
    mentor: Mapped[Mentor | None] = relationship()
    payments: Mapped[list["StudentPayment"]] = relationship(
        back_populates="enrolment", cascade="all, delete-orphan", order_by="StudentPayment.paid_date"
    )

    @property
    def balance_inr(self) -> Decimal:
        return max(self.fee_inr - self.amount_paid_inr, Decimal("0"))

    @property
    def payment_status(self) -> str:
        if self.amount_paid_inr <= 0:
            return "refunded" if any(p.kind == "refund" for p in self.payments) else "pending"
        return "paid" if self.amount_paid_inr >= self.fee_inr else "partial"

    @property
    def attendance_pct(self) -> float | None:
        if not self.batch or not self.batch.total_sessions:
            return None
        return round(min(self.sessions_attended / self.batch.total_sessions, 1.0) * 100, 1)

    @property
    def certificate_gaps(self) -> list[str]:
        """What still stands between this student and a certificate (empty = eligible)."""
        from app.constants import CERT_MIN_ATTENDANCE, CERT_MIN_SCORE

        if self.programme and self.programme.kind == "service":
            return ["Single services do not include a certificate"]
        gaps = []
        if self.payment_status != "paid":
            gaps.append("Fee not fully paid")
        pct = self.attendance_pct
        if pct is None:
            gaps.append("No batch sessions recorded")
        elif pct < CERT_MIN_ATTENDANCE * 100:
            gaps.append(f"Attendance {pct:.0f}% (needs {CERT_MIN_ATTENDANCE * 100:.0f}%)")
        if self.review_status != "reviewed" or self.review_score is None:
            gaps.append("Project/assessment not reviewed")
        elif self.review_score < CERT_MIN_SCORE:
            gaps.append(f"Score {self.review_score} (needs {CERT_MIN_SCORE})")
        return gaps

    @property
    def certificate_eligible(self) -> bool:
        return not self.certificate_gaps

    @property
    def programme_name(self) -> str:
        return self.programme.name if self.programme else ""

    @property
    def batch_name(self) -> str | None:
        return self.batch.name if self.batch else None

    @property
    def mentor_name(self) -> str | None:
        return self.mentor.name if self.mentor else None


class StudentPayment(Base):
    """Programme fee received (or refunded). Programme revenue is recognised by paid_date."""

    __tablename__ = "student_payments"

    id: Mapped[int] = mapped_column(primary_key=True)
    enrolment_id: Mapped[int] = mapped_column(ForeignKey("enrolments.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(10), default="payment")
    amount_inr: Mapped[Decimal] = mapped_column(Money)
    paid_date: Mapped[date] = mapped_column(Date, index=True)
    method: Mapped[str | None] = mapped_column(String(40))
    reference: Mapped[str | None] = mapped_column(String(120))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    enrolment: Mapped[Enrolment] = relationship(back_populates="payments")


class TalentApplication(TimestampMixin, Base):
    """Interest from developers, trainers, mentors and reviewers (Careers / Mentor page)."""

    __tablename__ = "talent_applications"

    id: Mapped[int] = mapped_column(primary_key=True)
    role: Mapped[str] = mapped_column(String(20), index=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255))
    phone: Mapped[str | None] = mapped_column(String(40))
    linkedin_url: Mapped[str | None] = mapped_column(String(300))
    years_experience: Mapped[int | None] = mapped_column(Integer)
    expertise: Mapped[str] = mapped_column(Text)
    message: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="new", index=True)


class MentorSlot(Base):
    """A time a mentor has opened for bookings."""

    __tablename__ = "mentor_slots"

    id: Mapped[int] = mapped_column(primary_key=True)
    mentor_id: Mapped[int] = mapped_column(ForeignKey("mentors.id", ondelete="CASCADE"), index=True)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    duration_min: Mapped[int] = mapped_column(Integer, default=45)
    is_booked: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    __table_args__ = (UniqueConstraint("mentor_id", "starts_at", name="uq_mentor_slot_time"),)


class Booking(TimestampMixin, Base):
    """A student's one-to-one session with a mentor (mentoring, project review, resume review, mock interview)."""

    __tablename__ = "bookings"

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    mentor_id: Mapped[int] = mapped_column(ForeignKey("mentors.id", ondelete="RESTRICT"), index=True)
    programme_id: Mapped[int] = mapped_column(ForeignKey("programmes.id", ondelete="RESTRICT"))  # the service
    slot_id: Mapped[int | None] = mapped_column(ForeignKey("mentor_slots.id", ondelete="SET NULL"))
    topic: Mapped[str] = mapped_column(String(200))
    details: Mapped[str | None] = mapped_column(Text)
    preferred_time: Mapped[str | None] = mapped_column(String(200))
    status: Mapped[str] = mapped_column(String(20), default="requested", index=True)
    scheduled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)
    duration_min: Mapped[int] = mapped_column(Integer, default=45)
    meeting_link: Mapped[str | None] = mapped_column(String(500))
    decline_reason: Mapped[str | None] = mapped_column(String(500))
    # Money (fee copied at booking time so later price changes don't rewrite history)
    fee_inr: Mapped[Decimal] = mapped_column(Money)
    payment_status: Mapped[str] = mapped_column(String(20), default="unpaid", index=True)
    amount_paid_inr: Mapped[Decimal] = mapped_column(Money, default=Decimal("0"))
    paid_on: Mapped[date | None] = mapped_column(Date)
    payment_ref: Mapped[str | None] = mapped_column(String(120))
    refunded_inr: Mapped[Decimal] = mapped_column(Money, default=Decimal("0"))
    refunded_on: Mapped[date | None] = mapped_column(Date)
    mentor_payout_inr: Mapped[Decimal | None] = mapped_column(Money)
    payout_status: Mapped[str] = mapped_column(String(20), default="pending")
    payout_paid_on: Mapped[date | None] = mapped_column(Date)
    # After the session
    mentor_notes: Mapped[str | None] = mapped_column(Text)
    student_rating: Mapped[int | None] = mapped_column(Integer)
    student_feedback: Mapped[str | None] = mapped_column(Text)
    admin_notes: Mapped[str | None] = mapped_column(Text)

    student: Mapped[User | None] = relationship()
    mentor: Mapped[Mentor] = relationship()
    programme: Mapped[Programme] = relationship()
    slot: Mapped[MentorSlot | None] = relationship()

    @property
    def code(self) -> str:
        return f"ZM-{self.id:04d}"
