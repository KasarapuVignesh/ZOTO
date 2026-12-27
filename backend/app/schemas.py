from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, PlainSerializer

from app.constants import (
    ActivityKind,
    BatchStatus,
    BookingPaymentStatus,
    BookingStatus,
    PayoutStatus,
    EnrolmentStatus,
    PaymentKind,
    PortfolioKind,
    ProgrammeKind,
    ReviewStatus,
    SkillLevel,
    StudentSource,
    TalentRole,
    TalentStatus,
    Track,
    EngagementStatus,
    EngagementType,
    InvoiceStatus,
    LeadSource,
    LeadStage,
    Role,
    ServiceType,
)

# Money is stored as Decimal but sent to clients as a JSON number.
Money = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]
Currency = Annotated[str, Field(pattern=r"^(INR|USD|GBP|EUR|AUD)$")]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- Auth ----------


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(ORM):
    id: int
    email: str
    full_name: str
    role: Role
    is_active: bool
    phone: str | None = None


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=8)
    role: Role = Role.sales


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Public enquiry ----------


class EnquiryIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    company: str | None = Field(default=None, max_length=160)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=40)
    country: str | None = Field(default=None, max_length=80)
    service: ServiceType
    roles_needed: list[str] = Field(default_factory=list, max_length=10)
    team_size: int | None = Field(default=None, ge=1, le=50)
    project_description: str = Field(min_length=10, max_length=5000)
    budget_range: str | None = Field(default=None, max_length=80)
    timeline: str | None = Field(default=None, max_length=80)
    wants_consultation: bool = True
    preferred_meeting_time: str | None = Field(default=None, max_length=120)
    source: LeadSource = LeadSource.website
    utm_source: str | None = Field(default=None, max_length=120)
    utm_campaign: str | None = Field(default=None, max_length=120)
    # Honeypot: real users never see or fill this field.
    website: str | None = None


class EnquiryAck(BaseModel):
    ok: bool = True
    reference: str
    message: str


# ---------- Leads ----------


class LeadBase(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    company: str | None = None
    email: EmailStr
    phone: str | None = None
    country: str | None = None
    service: ServiceType = ServiceType.software_development
    roles_needed: list[str] = Field(default_factory=list)
    team_size: int | None = None
    project_description: str = ""
    budget_range: str | None = None
    timeline: str | None = None
    source: LeadSource = LeadSource.outbound
    estimated_value_inr: Money | None = None
    follow_up_date: date | None = None


class LeadCreate(LeadBase):
    stage: LeadStage = LeadStage.new


class LeadUpdate(BaseModel):
    name: str | None = None
    company: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    country: str | None = None
    service: ServiceType | None = None
    roles_needed: list[str] | None = None
    team_size: int | None = None
    project_description: str | None = None
    budget_range: str | None = None
    timeline: str | None = None
    source: LeadSource | None = None
    stage: LeadStage | None = None
    estimated_value_inr: Money | None = None
    follow_up_date: date | None = None
    lost_reason: str | None = None
    owner_id: int | None = None


class ActivityIn(BaseModel):
    kind: ActivityKind = ActivityKind.note
    body: str = Field(min_length=1, max_length=5000)


class ActivityOut(ORM):
    id: int
    kind: str
    body: str
    from_stage: str | None
    to_stage: str | None
    created_at: datetime
    created_by_name: str | None = None


class LeadOut(ORM):
    id: int
    name: str
    company: str | None
    email: str
    phone: str | None
    country: str | None
    service: str
    roles_needed: list[str]
    team_size: int | None
    project_description: str
    budget_range: str | None
    timeline: str | None
    wants_consultation: bool
    preferred_meeting_time: str | None
    source: str
    utm_source: str | None
    utm_campaign: str | None
    stage: str
    estimated_value_inr: Money | None
    follow_up_date: date | None
    lost_reason: str | None
    owner_id: int | None
    client_id: int | None
    created_at: datetime
    updated_at: datetime


class LeadDetail(LeadOut):
    activities: list[ActivityOut] = []


class LeadPage(BaseModel):
    items: list[LeadOut]
    total: int


class ConvertLeadIn(BaseModel):
    """Mark a lead as won and create the client (and optionally the first engagement)."""

    client_name: str | None = None
    billing_currency: Currency = "INR"
    engagement_title: str | None = None
    engagement_type: EngagementType | None = None
    contract_value_inr: Money | None = None
    monthly_value_inr: Money | None = None
    start_date: date | None = None


# ---------- Clients & engagements ----------


class ClientIn(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    contact_name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    country: str | None = None
    billing_currency: Currency = "INR"
    notes: str | None = None


class ClientUpdate(BaseModel):
    name: str | None = None
    contact_name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    country: str | None = None
    billing_currency: Currency | None = None
    notes: str | None = None


class ClientOut(ORM):
    id: int
    name: str
    contact_name: str | None
    email: str | None
    phone: str | None
    country: str | None
    billing_currency: str
    notes: str | None
    created_at: datetime


class EngagementIn(BaseModel):
    client_id: int
    title: str = Field(min_length=1, max_length=200)
    type: EngagementType
    status: EngagementStatus = EngagementStatus.active
    description: str | None = None
    contract_value_inr: Money | None = None
    monthly_value_inr: Money | None = None
    monthly_cost_inr: Money | None = None
    start_date: date | None = None
    end_date: date | None = None


class EngagementUpdate(BaseModel):
    title: str | None = None
    type: EngagementType | None = None
    status: EngagementStatus | None = None
    description: str | None = None
    contract_value_inr: Money | None = None
    monthly_value_inr: Money | None = None
    monthly_cost_inr: Money | None = None
    start_date: date | None = None
    end_date: date | None = None


class EngagementOut(ORM):
    id: int
    client_id: int
    client_name: str = ""
    title: str
    type: str
    status: str
    description: str | None
    contract_value_inr: Money | None
    monthly_value_inr: Money | None
    monthly_cost_inr: Money | None
    start_date: date | None
    end_date: date | None
    created_at: datetime


# ---------- Invoices ----------


class InvoiceIn(BaseModel):
    client_id: int
    engagement_id: int | None = None
    issue_date: date
    due_date: date
    currency: Currency = "INR"
    fx_rate_to_inr: Decimal = Field(default=Decimal("1"), gt=0)
    amount: Money = Field(gt=0)
    status: InvoiceStatus = InvoiceStatus.sent
    description: str | None = None


class InvoiceUpdate(BaseModel):
    engagement_id: int | None = None
    issue_date: date | None = None
    due_date: date | None = None
    currency: Currency | None = None
    fx_rate_to_inr: Decimal | None = Field(default=None, gt=0)
    amount: Money | None = Field(default=None, gt=0)
    status: InvoiceStatus | None = None
    description: str | None = None


class PaymentIn(BaseModel):
    amount: Money = Field(gt=0)
    paid_date: date | None = None
    method: str | None = Field(default=None, max_length=40)
    reference: str | None = Field(default=None, max_length=120)


class PaymentOut(ORM):
    id: int
    amount: Money
    paid_date: date
    method: str | None
    reference: str | None


class InvoiceOut(ORM):
    id: int
    number: str
    client_id: int
    client_name: str
    engagement_id: int | None
    issue_date: date
    due_date: date
    currency: str
    fx_rate_to_inr: Money
    amount: Money
    amount_paid: Money
    amount_inr: Money
    paid_inr: Money
    balance: Money
    paid_date: date | None
    status: str
    is_overdue: bool
    description: str | None
    payments: list[PaymentOut] = []


# ---------- Content ----------


class PortfolioIn(BaseModel):
    slug: str = Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=120)
    title: str = Field(min_length=1, max_length=200)
    summary: str = Field(min_length=1, max_length=400)
    description: str = ""
    industry: str | None = None
    technologies: list[str] = Field(default_factory=list)
    outcomes: list[str] = Field(default_factory=list)
    image_url: str | None = None
    live_url: str | None = None
    kind: PortfolioKind = PortfolioKind.demo
    is_published: bool = False
    sort_order: int = 0


class PortfolioOut(ORM):
    id: int
    slug: str
    title: str
    summary: str
    description: str
    industry: str | None
    technologies: list[str]
    outcomes: list[str]
    image_url: str | None
    live_url: str | None
    kind: str
    is_published: bool
    sort_order: int


class TestimonialIn(BaseModel):
    author_name: str = Field(min_length=1, max_length=120)
    author_role: str | None = None
    company: str | None = None
    quote: str = Field(min_length=1)
    is_published: bool = False


class TestimonialOut(ORM):
    id: int
    author_name: str
    author_role: str | None
    company: str | None
    quote: str
    is_published: bool


class JobIn(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    location: str = "Remote (India)"
    employment_type: str = "Contract"
    description: str = Field(min_length=1)
    is_open: bool = True


class JobOut(ORM):
    id: int
    title: str
    location: str
    employment_type: str
    description: str
    is_open: bool


# ---------- Targets & dashboard ----------


class TargetsIn(BaseModel):
    projects: Money = Field(ge=0)
    dedicated: Money = Field(ge=0)
    programmes: Money = Field(ge=0)


class TargetsOut(TargetsIn):
    year: int
    total: Money


class StreamProgress(BaseModel):
    stream: str
    target: float
    invoiced: float
    collected: float


class MonthPoint(BaseModel):
    month: int
    invoiced: float
    collected: float
    cumulative_invoiced: float
    cumulative_target: float


class FunnelMonth(BaseModel):
    leads: int
    meetings: int
    proposals: int
    won: int
    targets: dict[str, int]


class Dashboard(BaseModel):
    year: int
    target_total: float
    invoiced: float
    collected: float
    outstanding: float
    overdue: float
    progress_pct: float
    expected_pct_by_today: float
    required_monthly_run_rate: float
    mrr: float
    mrr_gross_margin: float | None
    streams: list[StreamProgress]
    months: list[MonthPoint]
    pipeline_by_stage: dict[str, int]
    pipeline_value: float
    weighted_pipeline_value: float
    win_rate: float | None
    funnel_this_month: FunnelMonth
    follow_ups_due: int
    active_clients: int
    new_leads_unanswered: int
    students: "StudentKpis"
    mentorship: "MentorshipKpis"


class StudentKpis(BaseModel):
    applications_this_month: int
    paid_enrolments_this_month: int
    targets: dict[str, int]
    awaiting_review: int
    awaiting_payment: int
    active_students: int
    completion_rate: float | None
    avg_feedback: float | None
    next_batch: dict | None


# ---------- Industry Experience Programmes ----------

Url = Annotated[str, Field(max_length=500, pattern=r"^https?://")]


class SyllabusBlock(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    items: list[str] = Field(default_factory=list)


class ProgrammeIn(BaseModel):
    slug: str = Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=120)
    name: str = Field(min_length=1, max_length=200)
    kind: ProgrammeKind
    track: Track = Track.fullstack
    price_inr: Money = Field(ge=0)
    duration_label: str = Field(min_length=1, max_length=60)
    summary: str = Field(min_length=1, max_length=400)
    description: str = ""
    syllabus: list[SyllabusBlock] = Field(default_factory=list)
    technologies: list[str] = Field(default_factory=list)
    includes: list[str] = Field(default_factory=list)
    payment_link: Url | None = None
    is_active: bool = True
    sort_order: int = 0


class BatchPublic(ORM):
    id: int
    name: str
    start_date: date
    end_date: date
    schedule: str | None
    status: str
    seats_left: int = 0


class ProgrammePublic(ORM):
    id: int
    slug: str
    name: str
    kind: str
    track: str
    price_inr: Money
    duration_label: str
    summary: str
    description: str
    syllabus: list[SyllabusBlock]
    technologies: list[str]
    includes: list[str]
    sort_order: int
    upcoming_batches: list[BatchPublic] = []


class ProgrammeOut(ProgrammePublic):
    payment_link: str | None
    is_active: bool


class BatchIn(BaseModel):
    programme_id: int
    name: str = Field(min_length=1, max_length=160)
    start_date: date
    end_date: date
    capacity: int = Field(default=20, ge=1, le=500)
    total_sessions: int = Field(default=0, ge=0, le=200)
    schedule: str | None = Field(default=None, max_length=255)
    session_link: str | None = Field(default=None, max_length=500)
    status: BatchStatus = BatchStatus.open


class BatchUpdate(BaseModel):
    name: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    capacity: int | None = Field(default=None, ge=1, le=500)
    total_sessions: int | None = Field(default=None, ge=0, le=200)
    schedule: str | None = None
    session_link: str | None = None
    status: BatchStatus | None = None


class BatchOut(ORM):
    id: int
    programme_id: int
    programme_name: str = ""
    name: str
    start_date: date
    end_date: date
    capacity: int
    total_sessions: int
    schedule: str | None
    session_link: str | None
    status: str
    seats_taken: int = 0
    paid_count: int = 0
    collected_inr: float = 0


class MentorIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    title: str | None = None
    company: str | None = None
    years_experience: int | None = Field(default=None, ge=0, le=60)
    expertise: list[str] = Field(default_factory=list)
    bio: str = ""
    linkedin_url: Url | None = None
    photo_url: Url | None = None
    email: EmailStr | None = None
    availability: str | None = None
    is_public: bool = False
    is_active: bool = True
    accepting_bookings: bool = True
    # JSON column, so plain numbers: {"mentoring-session": 799}
    prices: dict[str, Annotated[float, Field(ge=0, le=100000)]] = Field(default_factory=dict)
    payout_pct: int = Field(default=60, ge=0, le=100)


class MentorPublic(ORM):
    id: int
    name: str
    title: str | None
    company: str | None
    years_experience: int | None
    expertise: list[str]
    bio: str
    linkedin_url: str | None
    photo_url: str | None


class MentorOut(MentorPublic):
    email: str | None
    availability: str | None
    is_public: bool
    is_active: bool
    accepting_bookings: bool
    prices: dict[str, Money]
    payout_pct: int
    account_email: str | None = None  # the mentor's app login, if created


class ApplicationIn(BaseModel):
    """Public student registration form (plan v2, section 6B)."""

    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=8, max_length=40)
    college: str = Field(min_length=2, max_length=200)
    course: str = Field(min_length=2, max_length=120)
    year_of_study: str = Field(min_length=1, max_length=60)
    interests: list[str] = Field(default_factory=list, max_length=10)
    skill_level: SkillLevel
    programme_id: int
    batch_id: int | None = None
    github_url: str | None = Field(default=None, max_length=300)
    linkedin_url: str | None = Field(default=None, max_length=300)
    motivation: str | None = Field(default=None, max_length=2000)
    source: StudentSource = StudentSource.website
    utm_source: str | None = Field(default=None, max_length=120)
    utm_campaign: str | None = Field(default=None, max_length=120)
    accept_terms: bool
    website: str | None = None  # honeypot


class ApplicationAck(BaseModel):
    ok: bool = True
    reference: str
    message: str


class StudentPaymentIn(BaseModel):
    kind: PaymentKind = PaymentKind.payment
    amount_inr: Money = Field(gt=0)
    paid_date: date | None = None
    method: str | None = Field(default=None, max_length=40)
    reference: str | None = Field(default=None, max_length=120)


class StudentPaymentOut(ORM):
    id: int
    kind: str
    amount_inr: Money
    paid_date: date
    method: str | None
    reference: str | None


class EnrolmentUpdate(BaseModel):
    status: EnrolmentStatus | None = None
    batch_id: int | None = None
    fee_inr: Money | None = Field(default=None, ge=0)
    sessions_attended: int | None = Field(default=None, ge=0, le=200)
    mentor_id: int | None = None
    project_title: str | None = None
    project_url: str | None = None
    review_status: ReviewStatus | None = None
    review_score: int | None = Field(default=None, ge=0, le=100)
    review_feedback: str | None = None
    resume_reviewed: bool | None = None
    mock_interview_done: bool | None = None
    feedback_rating: int | None = Field(default=None, ge=1, le=5)
    feedback_text: str | None = None
    notes: str | None = None


class EnrolmentOut(ORM):
    id: int
    name: str
    email: str
    phone: str
    college: str
    course: str
    year_of_study: str
    interests: list[str]
    skill_level: str
    github_url: str | None
    linkedin_url: str | None
    motivation: str | None
    source: str
    programme_id: int
    programme_name: str
    batch_id: int | None
    batch_name: str | None
    status: str
    fee_inr: Money
    amount_paid_inr: Money
    balance_inr: Money
    payment_status: str
    sessions_attended: int
    attendance_pct: float | None
    mentor_id: int | None
    mentor_name: str | None
    project_title: str | None
    project_url: str | None
    review_status: str
    review_score: int | None
    review_feedback: str | None
    resume_reviewed: bool
    mock_interview_done: bool
    certificate_no: str | None
    certificate_issued_on: date | None
    certificate_eligible: bool
    certificate_gaps: list[str]
    feedback_rating: int | None
    feedback_text: str | None
    notes: str | None
    created_at: datetime
    payments: list[StudentPaymentOut] = []


class EnrolmentPage(BaseModel):
    items: list[EnrolmentOut]
    total: int


class TalentIn(BaseModel):
    role: TalentRole
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=40)
    linkedin_url: str | None = Field(default=None, max_length=300)
    years_experience: int | None = Field(default=None, ge=0, le=60)
    expertise: str = Field(min_length=2, max_length=2000)
    message: str | None = Field(default=None, max_length=2000)
    website: str | None = None  # honeypot


class TalentOut(ORM):
    id: int
    role: str
    name: str
    email: str
    phone: str | None
    linkedin_url: str | None
    years_experience: int | None
    expertise: str
    message: str | None
    status: str
    created_at: datetime


class TalentUpdate(BaseModel):
    status: TalentStatus




# ---------- Mentorship: app accounts ----------


class StudentProfileIn(BaseModel):
    college: str = Field(min_length=2, max_length=200)
    course: str = Field(min_length=2, max_length=120)
    year_of_study: str = Field(min_length=1, max_length=60)
    interests: list[str] = Field(default_factory=list, max_length=10)
    skill_level: SkillLevel = SkillLevel.beginner
    github_url: str | None = Field(default=None, max_length=300)
    linkedin_url: str | None = Field(default=None, max_length=300)
    goals: str | None = Field(default=None, max_length=2000)


class StudentProfileOut(ORM):
    college: str
    course: str
    year_of_study: str
    interests: list[str]
    skill_level: SkillLevel
    github_url: str | None
    linkedin_url: str | None
    goals: str | None


class StudentRegister(StudentProfileIn):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    phone: str = Field(min_length=8, max_length=40)
    accept_terms: bool


class MentorSelfIn(BaseModel):
    """What a mentor can edit about themselves. Prices and payout are set by ZOTO."""

    title: str | None = Field(default=None, max_length=160)
    company: str | None = Field(default=None, max_length=160)
    years_experience: int | None = Field(default=None, ge=0, le=60)
    expertise: list[str] = Field(default_factory=list, max_length=12)
    bio: str = Field(default="", max_length=3000)
    linkedin_url: Url | None = None
    accepting_bookings: bool = True


class ProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, min_length=8, max_length=40)
    student: StudentProfileIn | None = None
    mentor: MentorSelfIn | None = None


class AppProfile(BaseModel):
    user: UserOut
    student: StudentProfileOut | None = None
    mentor: MentorOut | None = None


class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)


class AccountDelete(BaseModel):
    password: str


class MentorAccountIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


# ---------- Mentorship: browsing ----------


class ServicePrice(BaseModel):
    slug: str
    name: str
    summary: str
    duration_label: str
    price_inr: Money


class SlotOut(ORM):
    id: int
    starts_at: datetime
    duration_min: int
    is_booked: bool


class SlotIn(BaseModel):
    starts_at: datetime
    duration_min: int = Field(default=45, ge=15, le=180)


class MentorCard(MentorPublic):
    accepting_bookings: bool
    from_price_inr: Money | None = None
    sessions_completed: int = 0
    rating: float | None = None
    ratings_count: int = 0
    next_slot: datetime | None = None


class MentorDetail(MentorCard):
    services: list[ServicePrice]
    open_slots: list[SlotOut]
    reviews: list[dict]  # [{"rating": 5, "text": "...", "date": "2027-01-12"}] - no student names


# ---------- Mentorship: bookings ----------


class BookingIn(BaseModel):
    mentor_id: int
    service_slug: str
    slot_id: int | None = None
    preferred_time: str | None = Field(default=None, max_length=200)
    topic: str = Field(min_length=3, max_length=200)
    details: str | None = Field(default=None, max_length=3000)


class BookingFeedback(BaseModel):
    rating: int = Field(ge=1, le=5)
    feedback: str | None = Field(default=None, max_length=2000)


class MentorAccept(BaseModel):
    scheduled_at: datetime | None = None
    meeting_link: Url | None = None


class MentorDecline(BaseModel):
    reason: str | None = Field(default=None, max_length=500)


class MentorSchedule(BaseModel):
    scheduled_at: datetime | None = None
    meeting_link: Url | None = None


class MentorComplete(BaseModel):
    notes: str | None = Field(default=None, max_length=3000)


class BookingAdminUpdate(BaseModel):
    status: BookingStatus | None = None
    scheduled_at: datetime | None = None
    duration_min: int | None = Field(default=None, ge=15, le=180)
    meeting_link: Url | None = None
    admin_notes: str | None = Field(default=None, max_length=3000)
    mentor_payout_inr: Annotated[Decimal, Field(ge=0)] | None = None


class BookingPaymentIn(BaseModel):
    amount_inr: Annotated[Decimal, Field(gt=0)]
    paid_on: date
    reference: str | None = Field(default=None, max_length=120)


class BookingRefundIn(BaseModel):
    amount_inr: Annotated[Decimal, Field(gt=0)]
    refunded_on: date


class PayoutIn(BaseModel):
    paid_on: date


class BookingPerson(BaseModel):
    id: int | None
    name: str
    title: str | None = None
    company: str | None = None
    photo_url: str | None = None


class BookingStudent(BaseModel):
    id: int | None
    name: str
    college: str | None = None
    course: str | None = None
    year_of_study: str | None = None
    skill_level: str | None = None
    interests: list[str] = Field(default_factory=list)
    github_url: str | None = None
    linkedin_url: str | None = None
    goals: str | None = None
    # Staff only
    email: str | None = None
    phone: str | None = None


class BookingOut(BaseModel):
    id: int
    code: str
    status: BookingStatus
    service_slug: str
    service_name: str
    mentor: BookingPerson
    student: BookingStudent
    topic: str
    details: str | None
    preferred_time: str | None
    scheduled_at: datetime | None
    duration_min: int
    meeting_link: str | None  # students only see it once the session is confirmed
    decline_reason: str | None
    fee_inr: Money
    payment_status: BookingPaymentStatus
    amount_paid_inr: Money
    payment_link: str | None = None  # shown to the student while payment is due
    mentor_notes: str | None
    student_rating: int | None
    student_feedback: str | None
    created_at: datetime
    # Mentor and staff only
    mentor_payout_inr: Money | None = None
    payout_status: PayoutStatus | None = None
    payout_paid_on: date | None = None
    # Staff only
    paid_on: date | None = None
    payment_ref: str | None = None
    refunded_inr: Money | None = None
    refunded_on: date | None = None
    admin_notes: str | None = None


class BookingPage(BaseModel):
    items: list[BookingOut]
    total: int


class MentorSummary(BaseModel):
    pending_requests: int
    upcoming_sessions: int
    completed_sessions: int
    earnings_pending_inr: Money
    earnings_paid_inr: Money
    rating: float | None
    ratings_count: int


class MyEnrolment(BaseModel):
    """A programme enrolment the student made (matched by email)."""

    id: int
    programme_name: str
    batch_name: str | None
    batch_start: date | None
    status: EnrolmentStatus
    payment_status: str
    attendance_pct: float | None
    review_status: ReviewStatus
    review_score: int | None
    certificate_no: str | None


class MentorshipKpis(BaseModel):
    requests_this_month: int
    completed_this_month: int
    target_sessions: int
    awaiting_mentor: int
    awaiting_payment: int
    upcoming: int
    revenue_this_month: float
    payouts_due: float
    students_registered: int
    mentors_bookable: int


Dashboard.model_rebuild()
