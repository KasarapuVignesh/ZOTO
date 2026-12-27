"""Business vocabulary shared by the API, website and mobile app.

Clients fetch these through GET /api/v1/public/options so the dropdowns on every
surface stay in sync with what the backend validates.
"""

from enum import StrEnum


class Role(StrEnum):
    admin = "admin"
    sales = "sales"
    delivery = "delivery"
    # App accounts (mobile app): students book mentors, mentors run sessions.
    student = "student"
    mentor = "mentor"


STAFF_ROLES = {Role.admin.value, Role.sales.value, Role.delivery.value}


class ServiceType(StrEnum):
    software_development = "software_development"
    dedicated_team = "dedicated_team"
    maintenance = "maintenance"
    not_sure = "not_sure"


SERVICE_LABELS = {
    ServiceType.software_development: "Software development (website, web app, dashboard, API)",
    ServiceType.dedicated_team: "Dedicated developers / team",
    ServiceType.maintenance: "Maintenance & ongoing improvements",
    ServiceType.not_sure: "Not sure yet — need advice",
}


class LeadStage(StrEnum):
    new = "new"
    contacted = "contacted"
    meeting_scheduled = "meeting_scheduled"
    proposal_sent = "proposal_sent"
    negotiation = "negotiation"
    won = "won"
    lost = "lost"


STAGE_LABELS = {
    LeadStage.new: "New",
    LeadStage.contacted: "Contacted",
    LeadStage.meeting_scheduled: "Meeting scheduled",
    LeadStage.proposal_sent: "Proposal sent",
    LeadStage.negotiation: "Negotiation",
    LeadStage.won: "Won",
    LeadStage.lost: "Lost",
}

# Rough win probability per stage, used for the weighted pipeline forecast.
STAGE_PROBABILITY = {
    LeadStage.new: 0.05,
    LeadStage.contacted: 0.10,
    LeadStage.meeting_scheduled: 0.25,
    LeadStage.proposal_sent: 0.40,
    LeadStage.negotiation: 0.60,
    LeadStage.won: 1.0,
    LeadStage.lost: 0.0,
}

OPEN_STAGES = [s for s in LeadStage if s not in (LeadStage.won, LeadStage.lost)]


class LeadSource(StrEnum):
    website = "website"
    mobile_app = "mobile_app"
    linkedin = "linkedin"
    referral = "referral"
    outbound = "outbound"
    marketplace = "marketplace"
    partner_agency = "partner_agency"
    other = "other"


class ActivityKind(StrEnum):
    note = "note"
    call = "call"
    email = "email"
    meeting = "meeting"
    proposal = "proposal"
    stage_change = "stage_change"


class EngagementType(StrEnum):
    fixed_price = "fixed_price"
    time_materials = "time_materials"
    retainer = "retainer"
    dedicated_developer = "dedicated_developer"
    dedicated_squad = "dedicated_squad"
    managed_team = "managed_team"


ENGAGEMENT_LABELS = {
    EngagementType.fixed_price: "Fixed-price project",
    EngagementType.time_materials: "Time & materials",
    EngagementType.retainer: "Maintenance retainer",
    EngagementType.dedicated_developer: "Dedicated developer",
    EngagementType.dedicated_squad: "Dedicated squad",
    EngagementType.managed_team: "Managed dedicated team",
}

RECURRING_ENGAGEMENTS = {
    EngagementType.retainer,
    EngagementType.dedicated_developer,
    EngagementType.dedicated_squad,
    EngagementType.managed_team,
}


class RevenueStream(StrEnum):
    projects = "projects"
    dedicated = "dedicated"
    programmes = "programmes"


# Plan v2: maintenance retainers count towards project-based software development.
ENGAGEMENT_STREAM = {
    EngagementType.fixed_price: RevenueStream.projects,
    EngagementType.time_materials: RevenueStream.projects,
    EngagementType.retainer: RevenueStream.projects,
    EngagementType.dedicated_developer: RevenueStream.dedicated,
    EngagementType.dedicated_squad: RevenueStream.dedicated,
    EngagementType.managed_team: RevenueStream.dedicated,
}


class EngagementStatus(StrEnum):
    proposed = "proposed"
    active = "active"
    paused = "paused"
    completed = "completed"
    cancelled = "cancelled"


class InvoiceStatus(StrEnum):
    draft = "draft"
    sent = "sent"
    paid = "paid"
    void = "void"


CURRENCIES = ["INR", "USD", "GBP", "EUR", "AUD"]

BUDGET_RANGES = [
    "Under ₹1 lakh / $1.5k",
    "₹1–3 lakh / $1.5k–4k",
    "₹3–8 lakh / $4k–10k",
    "₹8–20 lakh / $10k–25k",
    "Above ₹20 lakh / $25k+",
    "Monthly engagement",
    "Not sure yet",
]

TIMELINES = [
    "ASAP (within 2 weeks)",
    "Within 1 month",
    "1–3 months",
    "3+ months",
    "Just exploring",
]

DEDICATED_ROLES = [
    "Frontend developer",
    "Backend developer",
    "Full-stack developer",
    "QA engineer",
    "UI/UX designer",
    "Technical lead",
]

COUNTRIES = [
    "India",
    "United States",
    "United Kingdom",
    "Australia",
    "Germany",
    "Netherlands",
    "France",
    "Ireland",
    "United Arab Emirates",
    "Singapore",
    "Canada",
    "Other",
]

# Default plan for 2027 from the MVP document v2.0 (INR).
DEFAULT_TARGETS = {
    RevenueStream.projects: 2_000_000,
    RevenueStream.dedicated: 2_000_000,
    RevenueStream.programmes: 1_000_000,
}

# Revenue ramp: a new services firm grows month by month, so the yearly target is
# phased rather than flat. Weights 2..13 give cumulative milestones of
# 10% by March, 30% by June, 60% by September and 100% by December.
MONTHLY_TARGET_WEIGHTS = [m + 1 for m in range(1, 13)]

# Monthly funnel targets from the plan's KPI table (lower bound of each range).
MONTHLY_FUNNEL_TARGETS = {"leads": 20, "meetings": 5, "proposals": 3}


# ---------- Industry Experience Programmes (plan v2.0, service 3) ----------


class ProgrammeKind(StrEnum):
    training_week = "training_week"  # Programme A: one-week industry training
    experience_month = "experience_month"  # Programme B: one-month industry experience
    experience_premium = "experience_premium"  # Premium one-month
    service = "service"  # mentoring session, project review, resume review, mock interview


class Track(StrEnum):
    frontend = "frontend"
    backend = "backend"
    fullstack = "fullstack"
    general = "general"


class BatchStatus(StrEnum):
    open = "open"
    running = "running"
    completed = "completed"
    cancelled = "cancelled"


class EnrolmentStatus(StrEnum):
    applied = "applied"  # form received
    confirmed = "confirmed"  # application reviewed and accepted, awaiting fee
    enrolled = "enrolled"  # fee paid
    completed = "completed"
    dropped = "dropped"
    rejected = "rejected"
    refunded = "refunded"


# Statuses that occupy a seat in a batch.
SEAT_STATUSES = {"confirmed", "enrolled", "completed"}


class SkillLevel(StrEnum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class ReviewStatus(StrEnum):
    not_submitted = "not_submitted"
    submitted = "submitted"
    reviewed = "reviewed"


class StudentSource(StrEnum):
    website = "website"
    mobile_app = "mobile_app"
    college = "college"
    linkedin = "linkedin"
    instagram = "instagram"
    whatsapp = "whatsapp"
    referral = "referral"
    other = "other"


class PaymentKind(StrEnum):
    payment = "payment"
    refund = "refund"


class TalentRole(StrEnum):
    developer = "developer"
    trainer = "trainer"
    mentor = "mentor"
    reviewer = "reviewer"


class TalentStatus(StrEnum):
    new = "new"
    contacted = "contacted"
    onboarded = "onboarded"
    declined = "declined"


class PortfolioKind(StrEnum):
    client = "client"  # delivered for a paying client, published with permission
    demo = "demo"  # ZOTO demonstration build
    student = "student"  # built by programme students


# Certificate eligibility for batch programmes ("based on defined criteria").
CERT_MIN_ATTENDANCE = 0.75  # share of batch sessions attended
CERT_MIN_SCORE = 60  # project review / assessment score out of 100

STUDENT_YEARS = ["2nd year", "3rd year", "4th year", "BCA", "MCA", "Recent graduate", "Working / job seeker"]
STUDENT_INTERESTS = ["Frontend (React)", "Backend (Python / FastAPI)", "Full-stack", "Databases & SQL", "Git & GitHub",
                     "Cloud & DevOps", "Data & AI"]

# Monthly student funnel targets: one batch of 15-20 a month to reach ~100 one-month enrolments.
MONTHLY_STUDENT_TARGETS = {"applications": 30, "paid_enrolments": 9}


# ---------- Mentorship (mobile app: students book one-to-one sessions with mentors) ----------


class BookingStatus(StrEnum):
    requested = "requested"  # student asked; waiting for the mentor
    accepted = "accepted"  # mentor said yes; waiting for payment
    confirmed = "confirmed"  # paid and scheduled
    completed = "completed"  # session done
    declined = "declined"  # mentor said no
    cancelled = "cancelled"  # student or ZOTO cancelled


OPEN_BOOKING_STATUSES = [BookingStatus.requested.value, BookingStatus.accepted.value, BookingStatus.confirmed.value]


class BookingPaymentStatus(StrEnum):
    unpaid = "unpaid"
    paid = "paid"
    refunded = "refunded"


class PayoutStatus(StrEnum):
    pending = "pending"
    paid = "paid"


# Founder decision (unconfirmed): mentors receive 60% of the session fee, ZOTO keeps 40%.
DEFAULT_MENTOR_PAYOUT_PCT = 60
# A student can have at most this many requests waiting at once (stops spam requests).
MAX_OPEN_REQUESTS_PER_STUDENT = 3
MONTHLY_MENTORSHIP_TARGETS = {"sessions": 20}
