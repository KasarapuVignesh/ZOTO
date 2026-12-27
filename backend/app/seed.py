"""Idempotent seed: first admin user, default 2027 targets, demo portfolio, first job.

Usage:  python -m app.seed
"""

from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.constants import DEFAULT_TARGETS
from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models import Batch, PortfolioItem, Programme, RevenueTarget, User

DEMO_PROJECTS = [
    {
        "slug": "clinic-booking-platform",
        "title": "Clinic appointment & patient portal",
        "summary": "Online booking, reminders and a staff dashboard for a multi-doctor clinic.",
        "description": (
            "A demonstration build showing how a small healthcare business can replace phone "
            "and paper booking. Patients book slots online and get WhatsApp/email reminders; "
            "staff manage schedules and patient history from a role-based dashboard."
        ),
        "industry": "Healthcare / SMB",
        "technologies": ["Next.js", "TypeScript", "FastAPI", "PostgreSQL", "Tailwind CSS"],
        "outcomes": [
            "Self-service booking flow in 3 steps",
            "Role-based staff dashboard",
            "Automated reminder workflow",
        ],
        "kind": "demo",
        "is_published": True,
        "sort_order": 1,
    },
    {
        "slug": "sales-analytics-dashboard",
        "title": "Sales & operations analytics dashboard",
        "summary": "One live dashboard replacing a dozen spreadsheets for a distribution business.",
        "description": (
            "A demonstration build that pulls orders, inventory and collections into one "
            "PostgreSQL warehouse and shows owners the numbers they check every morning: "
            "revenue, margin by product, stock-outs and overdue payments."
        ),
        "industry": "Distribution / SMB",
        "technologies": ["React", "TypeScript", "Python", "FastAPI", "PostgreSQL"],
        "outcomes": [
            "Daily KPIs in one screen",
            "Automated data import from spreadsheets",
            "Overdue-payment alerts",
        ],
        "kind": "demo",
        "is_published": True,
        "sort_order": 2,
    },
]


TECH = ["HTML/CSS", "JavaScript", "React", "Python", "FastAPI", "PostgreSQL", "Git & GitHub"]

# Prices are the plan's *test* prices (section 9C). Validate with the first batches.
PROGRAMMES = [
    {
        "slug": "one-week-industry-training",
        "name": "One-week industry training",
        "kind": "training_week",
        "track": "fullstack",
        "price_inr": Decimal("1499"),
        "duration_label": "1 week · 6 live sessions",
        "summary": "A fast, expert-led introduction to how real software teams build web applications.",
        "description": "Six evening sessions led by working engineers. You'll write code every day, learn the "
        "professional workflow (Git, pull requests, code review) and finish with a short assessment.",
        "syllabus": [
            {"title": "Day 1 — How software teams work", "items": ["Roles in a product team", "Agile sprints and tickets", "Setting up a professional dev environment"]},
            {"title": "Day 2 — Git & GitHub", "items": ["Branches and commits", "Pull requests and code review", "Resolving conflicts"]},
            {"title": "Day 3 — Frontend essentials", "items": ["Components with React", "State and props", "Calling an API"]},
            {"title": "Day 4 — Backend essentials", "items": ["REST APIs with FastAPI", "Validation and errors", "Testing an endpoint"]},
            {"title": "Day 5 — Data", "items": ["SQL basics with PostgreSQL", "Modelling a simple app", "Connecting the pieces"]},
            {"title": "Day 6 — Assessment", "items": ["Hands-on coding task", "Group doubt clearing", "What to learn next"]},
        ],
        "technologies": TECH,
        "includes": [
            "Expert-led technical training (6 live sessions)",
            "Practical coding exercises every day",
            "Group doubt-clearing sessions",
            "Introduction to professional development workflows",
            "Completion assessment",
        ],
        "sort_order": 1,
    },
    {
        "slug": "one-month-industry-experience",
        "name": "One-month industry experience programme",
        "kind": "experience_month",
        "track": "fullstack",
        "price_inr": Decimal("8499"),
        "duration_label": "4 weeks · 16 live sessions + project",
        "summary": "Four weeks of structured learning and a real full-stack project, reviewed by industry mentors.",
        "description": "Build and ship a complete web application the way professional teams do: tickets, "
        "branches, pull requests, code reviews and a demo. Finish with a reviewed project, an "
        "improved resume and a mock technical interview.",
        "syllabus": [
            {"title": "Week 1 — Expert-led technical training", "items": ["React components, state and routing", "FastAPI, REST and validation", "PostgreSQL and data modelling", "Git and GitHub workflow"]},
            {"title": "Week 2 — Hands-on project development", "items": ["Project kickoff and requirements", "Breaking work into tickets", "Building the frontend and API", "Daily stand-up practice"]},
            {"title": "Week 3 — Mentor guidance and code reviews", "items": ["Pull-request reviews by mentors", "Authentication and deployment", "Collaboration in small teams", "Fixing review feedback"]},
            {"title": "Week 4 — Evaluation and career preparation", "items": ["Project demo and evaluation", "Resume preparation", "One mock technical interview", "Feedback and next steps"]},
        ],
        "technologies": TECH,
        "includes": [
            "16 expert-led live sessions",
            "Hands-on full-stack project",
            "Git and GitHub team workflow",
            "Industry mentor guidance",
            "Project and code review",
            "Resume preparation",
            "One mock interview",
            "Completion certificate for students who meet the criteria",
        ],
        "sort_order": 2,
    },
    {
        "slug": "one-month-premium",
        "name": "One-month programme — Premium",
        "kind": "experience_premium",
        "track": "fullstack",
        "price_inr": Decimal("13999"),
        "duration_label": "4 weeks · 16 live sessions + 1:1 mentoring",
        "summary": "The one-month programme with personal mentoring and extra review rounds, in a smaller group.",
        "description": "Everything in the one-month industry experience programme, plus fixed extra one-to-one time.",
        "syllabus": [],
        "technologies": TECH,
        "includes": [
            "Everything in the one-month programme",
            "3 one-to-one mentor sessions (45 minutes each)",
            "2 additional project review rounds",
            "Second mock interview with written feedback",
            "Small group (maximum 5 premium seats per batch)",
        ],
        "sort_order": 3,
    },
    {
        "slug": "mentoring-session", "name": "One-to-one mentoring session", "kind": "service", "track": "general",
        "price_inr": Decimal("499"), "duration_label": "45 minutes, online",
        "summary": "Talk through a technical problem, learning plan or career question with an industry mentor.",
        "includes": ["45-minute video session", "Written summary of next steps"], "sort_order": 10,
    },
    {
        "slug": "project-review", "name": "Individual project review", "kind": "service", "track": "general",
        "price_inr": Decimal("999"), "duration_label": "Written review + 30-minute walkthrough",
        "summary": "An experienced engineer reviews your project's code, structure and README.",
        "includes": ["Code and architecture review of one repository", "Written feedback", "30-minute walkthrough call"], "sort_order": 11,
    },
    {
        "slug": "resume-review", "name": "Resume review", "kind": "service", "track": "general",
        "price_inr": Decimal("499"), "duration_label": "Written feedback within 3 working days",
        "summary": "Specific, line-by-line feedback to make your resume clear for software roles.",
        "includes": ["Line-by-line written feedback", "One revision check"], "sort_order": 12,
    },
    {
        "slug": "mock-interview", "name": "Mock technical interview", "kind": "service", "track": "general",
        "price_inr": Decimal("699"), "duration_label": "45 minutes, online",
        "summary": "Practise a realistic technical interview and get honest, written feedback.",
        "includes": ["45-minute interview", "Written feedback on strengths and gaps"], "sort_order": 13,
    },
]

# First batches, per the 90-day roadmap (announce in January, run in February 2027). Edit in the admin.
FIRST_BATCHES = {
    "one-week-industry-training": dict(name="Full-stack week — Batch 1", start_date=date(2027, 1, 25), end_date=date(2027, 1, 30),
                                       capacity=40, total_sessions=6, schedule="Mon–Sat, 7–9 pm IST · online"),
    "one-month-industry-experience": dict(name="Full-stack — February 2027", start_date=date(2027, 2, 1), end_date=date(2027, 2, 27),
                                          capacity=20, total_sessions=16, schedule="Mon–Thu, 7–9 pm IST + Saturday project lab · online"),
    "one-month-premium": dict(name="Full-stack Premium — February 2027", start_date=date(2027, 2, 1), end_date=date(2027, 2, 27),
                              capacity=5, total_sessions=16, schedule="Same sessions as the February batch + 1:1 slots"),
}


def seed(db: Session) -> None:
    settings = get_settings()
    email = settings.admin_email.lower()
    if not db.scalar(select(User).where(User.email == email)):
        db.add(User(
            email=email,
            full_name=settings.admin_name,
            hashed_password=hash_password(settings.admin_password),
            role="admin",
        ))
        print(f"Created admin {email}")

    for stream, value in DEFAULT_TARGETS.items():
        exists = db.scalar(
            select(RevenueTarget).where(RevenueTarget.year == 2027, RevenueTarget.stream == stream.value)
        )
        if not exists:
            db.add(RevenueTarget(year=2027, stream=stream.value, target_inr=Decimal(value)))

    for project in DEMO_PROJECTS:
        if not db.scalar(select(PortfolioItem).where(PortfolioItem.slug == project["slug"])):
            db.add(PortfolioItem(**project))

    for data in PROGRAMMES:
        if db.scalar(select(Programme).where(Programme.slug == data["slug"])):
            continue
        programme = Programme(**{"description": "", "syllabus": [], "technologies": [], **data})
        db.add(programme)
        db.flush()
        if data["slug"] in FIRST_BATCHES:
            db.add(Batch(programme_id=programme.id, **FIRST_BATCHES[data["slug"]]))

    db.commit()


if __name__ == "__main__":
    with SessionLocal() as session:
        seed(session)
    print("Seed complete.")
