"""Demo data for trying the mobile app locally: NEVER run against production.

Creates clearly labelled demo mentors (with open time slots), one demo mentor login and
one demo student login. Real mentors are added by the founder in the web admin
(Mentors & talent), and only genuine profiles may be published.

    python -m app.seed_demo
"""

from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models import Mentor, MentorSlot, StudentProfile, User

DEMO_PASSWORD = "Demo!2027"

MENTORS = [
    {
        "name": "Demo Mentor: Backend",
        "title": "Senior Backend Engineer (demo profile)",
        "company": "Demo Co.",
        "years_experience": 9,
        "expertise": ["Backend (Python / FastAPI)", "Databases & SQL", "System design"],
        "bio": "Demo profile for testing the app. Reviews APIs, database design and project structure.",
        "login": "mentor.demo@zoto.com",
        "prices": {"mentoring-session": 699},
    },
    {
        "name": "Demo Mentor: Frontend",
        "title": "Frontend Lead (demo profile)",
        "company": "Demo Co.",
        "years_experience": 7,
        "expertise": ["Frontend (React)", "Full-stack", "Git & GitHub"],
        "bio": "Demo profile for testing the app. Helps with React projects, code reviews and portfolios.",
    },
    {
        "name": "Demo Mentor: Careers",
        "title": "Engineering Manager (demo profile)",
        "company": "Demo Co.",
        "years_experience": 12,
        "expertise": ["Interviews", "Resume", "Career guidance"],
        "bio": "Demo profile for testing the app. Runs mock interviews and resume reviews.",
    },
]


def main() -> None:
    if get_settings().environment == "production":
        raise SystemExit("Refusing to load demo data in production.")
    with SessionLocal() as db:
        today = datetime.now(UTC).replace(minute=0, second=0, microsecond=0)
        for data in MENTORS:
            data = dict(data)
            login = data.pop("login", None)
            mentor = db.scalar(select(Mentor).where(Mentor.name == data["name"]))
            if mentor is None:
                mentor = Mentor(**data, is_public=True, accepting_bookings=True)
                db.add(mentor)
                db.flush()
                for day in range(1, 8):
                    for hour_utc in (13, 14):  # 6:30 pm and 7:30 pm IST
                        starts = (today + timedelta(days=day)).replace(hour=hour_utc, minute=0)
                        db.add(MentorSlot(mentor_id=mentor.id, starts_at=starts, duration_min=45))
            if login and mentor.user_id is None:
                user = db.scalar(select(User).where(User.email == login))
                if user is None:
                    user = User(email=login, full_name=mentor.name, role="mentor",
                                hashed_password=hash_password(DEMO_PASSWORD))
                    db.add(user)
                    db.flush()
                mentor.user_id = user.id

        if not db.scalar(select(User).where(User.email == "student.demo@zoto.com")):
            student = User(email="student.demo@zoto.com", full_name="Demo Student", role="student",
                           phone="+91 90000 00000", hashed_password=hash_password(DEMO_PASSWORD))
            student.student_profile = StudentProfile(
                college="Demo Engineering College", course="B.Tech CSE", year_of_study="3rd year",
                interests=["Full-stack"], skill_level="beginner",
            )
            db.add(student)
        db.commit()
    print("Demo data loaded.")
    print(f"  Student: student.demo@zoto.com / {DEMO_PASSWORD}")
    print(f"  Mentor:  mentor.demo@zoto.com / {DEMO_PASSWORD}")


if __name__ == "__main__":
    main()
