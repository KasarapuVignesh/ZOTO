"""Mentorship marketplace: student sign-up, browsing, booking, mentor workflow, founder controls."""

from datetime import UTC, date, datetime, timedelta

import pytest

API = "/api/v1"


def bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def student_payload(**over):
    data = {
        "full_name": "Asha Rao", "email": "asha@example.com", "password": "student-pass",
        "phone": "+91 98765 43210", "college": "PES University", "course": "B.Tech CSE",
        "year_of_study": "3rd year", "interests": ["Full-stack"], "skill_level": "beginner",
        "github_url": "https://github.com/asha", "accept_terms": True,
    }
    data.update(over)
    return data


def in_days(days: float, hour: int = 18) -> str:
    d = datetime.now(UTC) + timedelta(days=days)
    return d.replace(hour=hour, minute=0, second=0, microsecond=0).isoformat()


@pytest.fixture()
def world(client, auth):
    """A service, a public mentor with an app login and a slot, and a signed-in student."""
    service = client.post(f"{API}/programmes", headers=auth, json={
        "slug": "mentoring-session", "name": "One-to-one mentoring session", "kind": "service",
        "track": "general", "price_inr": 499, "duration_label": "45 minutes", "summary": "Career and code guidance",
        "payment_link": "https://rzp.io/l/mentoring",
    })
    assert service.status_code == 201, service.text
    client.post(f"{API}/programmes", headers=auth, json={
        "slug": "mock-interview", "name": "Mock technical interview", "kind": "service", "track": "general",
        "price_inr": 699, "duration_label": "45 minutes", "summary": "Practice interview",
    })
    mentor = client.post(f"{API}/mentors", headers=auth, json={
        "name": "Ravi Kumar", "title": "Senior Engineer", "company": "Acme", "years_experience": 8,
        "expertise": ["Backend", "System design"], "bio": "Builds APIs.", "email": "ravi@acme.dev",
        "is_public": True, "prices": {"mentoring-session": 799}, "payout_pct": 60,
    }).json()
    r = client.post(f"{API}/mentors/{mentor['id']}/account", headers=auth,
                    json={"email": "ravi@acme.dev", "password": "mentor-pass"})
    assert r.status_code == 200 and r.json()["account_email"] == "ravi@acme.dev"
    m_tok = client.post(f"{API}/auth/login", json={"email": "ravi@acme.dev", "password": "mentor-pass"}).json()
    slot = client.post(f"{API}/mentor/slots", headers=bearer(m_tok["access_token"]),
                       json={"starts_at": in_days(3), "duration_min": 45})
    assert slot.status_code == 201, slot.text
    reg = client.post(f"{API}/app/register", json=student_payload())
    assert reg.status_code == 201, reg.text
    return {
        "mentor": mentor, "slot": slot.json(),
        "mentor_h": bearer(m_tok["access_token"]), "student_h": bearer(reg.json()["access_token"]),
    }


def test_register_and_profile(client):
    r = client.post(f"{API}/app/register", json=student_payload())
    assert r.status_code == 201
    assert r.json()["user"]["role"] == "student"
    h = bearer(r.json()["access_token"])
    me = client.get(f"{API}/app/me", headers=h).json()
    assert me["student"]["college"] == "PES University"
    assert client.post(f"{API}/app/register", json=student_payload()).status_code == 409
    assert client.post(f"{API}/app/register", json=student_payload(email="b@x.com", accept_terms=False)).status_code == 422

    upd = client.patch(f"{API}/app/me", headers=h, json={"student": {**student_payload(), "goals": "Get a backend role"}})
    assert upd.status_code == 200 and upd.json()["student"]["goals"] == "Get a backend role"
    # students can't edit a mentor profile
    assert client.patch(f"{API}/app/me", headers=h, json={"mentor": {"bio": "x"}}).status_code == 403


def test_students_and_mentors_are_locked_out_of_staff_routes(client, world):
    for h in (world["student_h"], world["mentor_h"]):
        for path in ("/leads", "/dashboard", "/bookings", "/mentors", "/enrolments", "/auth/users"):
            assert client.get(f"{API}{path}", headers=h).status_code == 403, path
    # but /auth/me works for any account
    assert client.get(f"{API}/auth/me", headers=world["student_h"]).json()["role"] == "student"


def test_staff_cannot_create_app_roles_via_team_endpoint(client, auth):
    r = client.post(f"{API}/auth/users", headers=auth,
                    json={"email": "x@y.com", "full_name": "X", "password": "password1", "role": "student"})
    assert r.status_code == 422


def test_browse_and_detail(client, world):
    cards = client.get(f"{API}/public/mentors").json()
    assert len(cards) == 1
    card = cards[0]
    assert card["from_price_inr"] == 699  # mock interview at standard price is the cheapest
    assert card["next_slot"] is not None
    assert "email" not in card and "prices" not in card  # internal fields stay private
    assert client.get(f"{API}/public/mentors?q=system").json()
    assert client.get(f"{API}/public/mentors?q=frontend").json() == []
    assert client.get(f"{API}/public/mentors?expertise=backend").json()

    detail = client.get(f"{API}/public/mentors/{world['mentor']['id']}").json()
    prices = {s["slug"]: s["price_inr"] for s in detail["services"]}
    assert prices == {"mentoring-session": 799, "mock-interview": 699}  # founder override applied
    assert [s["id"] for s in detail["open_slots"]] == [world["slot"]["id"]]


def test_full_booking_lifecycle(client, auth, world):
    sh, mh = world["student_h"], world["mentor_h"]
    r = client.post(f"{API}/app/bookings", headers=sh, json={
        "mentor_id": world["mentor"]["id"], "service_slug": "mentoring-session",
        "slot_id": world["slot"]["id"], "topic": "Review my FastAPI project",
    })
    assert r.status_code == 201, r.text
    b = r.json()
    assert b["status"] == "requested" and b["fee_inr"] == 799 and b["code"] == "ZM-0001"
    assert b["scheduled_at"] is not None
    assert "mentor_payout_inr" not in b or b["mentor_payout_inr"] is None

    # the slot is gone for everyone else
    detail = client.get(f"{API}/public/mentors/{world['mentor']['id']}").json()
    assert detail["open_slots"] == []

    # mentor sees the request with the student's profile but not their contact details
    reqs = client.get(f"{API}/mentor/bookings", headers=mh).json()
    assert reqs[0]["student"]["college"] == "PES University"
    assert reqs[0]["student"]["email"] is None and reqs[0]["student"]["phone"] is None

    acc = client.post(f"{API}/mentor/bookings/{b['id']}/accept", headers=mh,
                      json={"meeting_link": "https://meet.google.com/abc-defg-hij"})
    assert acc.json()["status"] == "accepted"

    mine = client.get(f"{API}/app/bookings/{b['id']}", headers=sh).json()
    assert mine["meeting_link"] is None  # hidden until paid
    assert mine["payment_link"] == "https://rzp.io/l/mentoring"

    # founder records payment -> confirmed, payout = 60% of 799 rounded
    pay = client.post(f"{API}/bookings/{b['id']}/payment", headers=auth,
                      json={"amount_inr": 799, "paid_on": date.today().isoformat(), "reference": "pay_123"})
    assert pay.status_code == 200, pay.text
    assert pay.json()["status"] == "confirmed" and pay.json()["mentor_payout_inr"] == 479
    assert pay.json()["student"]["email"] == "asha@example.com"  # staff see contact details

    mine = client.get(f"{API}/app/bookings/{b['id']}", headers=sh).json()
    assert mine["meeting_link"] == "https://meet.google.com/abc-defg-hij"
    assert mine["payment_link"] is None

    # students can't cancel a paid session themselves
    assert client.post(f"{API}/app/bookings/{b['id']}/cancel", headers=sh).status_code == 409
    # can't complete before it starts
    assert client.post(f"{API}/mentor/bookings/{b['id']}/complete", headers=mh, json={}).status_code == 409

    # founder moves it into the past (e.g. rescheduled), mentor completes
    client.patch(f"{API}/bookings/{b['id']}", headers=auth,
                 json={"scheduled_at": (datetime.now(UTC) - timedelta(hours=1)).isoformat()})
    done = client.post(f"{API}/mentor/bookings/{b['id']}/complete", headers=mh, json={"notes": "Add tests"})
    assert done.json()["status"] == "completed"

    rated = client.post(f"{API}/app/bookings/{b['id']}/feedback", headers=sh, json={"rating": 5, "feedback": "Great"})
    assert rated.json()["student_rating"] == 5

    summary = client.get(f"{API}/mentor/summary", headers=mh).json()
    assert summary["completed_sessions"] == 1 and summary["earnings_pending_inr"] == 479 and summary["rating"] == 5

    dash = client.get(f"{API}/dashboard?year={date.today().year}", headers=auth).json()
    assert dash["mentorship"]["revenue_this_month"] == 799
    assert dash["mentorship"]["payouts_due"] == 479
    assert dash["mentorship"]["students_registered"] == 1
    programmes = next(s for s in dash["streams"] if s["stream"] == "programmes")
    assert programmes["collected"] == 799

    assert client.get(f"{API}/bookings?needs_action=true", headers=auth).json()["total"] == 1
    paid = client.post(f"{API}/bookings/{b['id']}/payout", headers=auth, json={"paid_on": date.today().isoformat()})
    assert paid.json()["payout_status"] == "paid"
    assert client.get(f"{API}/mentor/summary", headers=mh).json()["earnings_paid_inr"] == 479

    card = client.get(f"{API}/public/mentors").json()[0]
    assert card["sessions_completed"] == 1 and card["rating"] == 5
    assert client.get(f"{API}/public/mentors/{world['mentor']['id']}").json()["reviews"][0]["text"] == "Great"


def test_decline_frees_slot_and_cancel(client, world):
    sh, mh = world["student_h"], world["mentor_h"]
    body = {"mentor_id": world["mentor"]["id"], "service_slug": "mock-interview",
            "slot_id": world["slot"]["id"], "topic": "Practice DSA interview"}
    b = client.post(f"{API}/app/bookings", headers=sh, json=body).json()
    # same slot can't be taken twice
    assert client.post(f"{API}/app/bookings", headers=sh, json=body).status_code == 409
    # the mentor can't delete a requested slot
    assert client.delete(f"{API}/mentor/slots/{world['slot']['id']}", headers=mh).status_code == 409

    d = client.post(f"{API}/mentor/bookings/{b['id']}/decline", headers=mh, json={"reason": "Travelling"})
    assert d.json()["status"] == "declined"
    assert client.get(f"{API}/public/mentors/{world['mentor']['id']}").json()["open_slots"]

    # request with a free-text time, then cancel it
    b2 = client.post(f"{API}/app/bookings", headers=sh, json={
        "mentor_id": world["mentor"]["id"], "service_slug": "mock-interview",
        "preferred_time": "Weekday evenings", "topic": "Mock interview",
    }).json()
    assert b2["scheduled_at"] is None
    # mentor must set a time when accepting a request without a slot
    assert client.post(f"{API}/mentor/bookings/{b2['id']}/accept", headers=mh, json={}).status_code == 422
    assert client.post(f"{API}/app/bookings/{b2['id']}/cancel", headers=sh).json()["status"] == "cancelled"


def test_request_limits_and_validation(client, world):
    sh = world["student_h"]
    base = {"mentor_id": world["mentor"]["id"], "service_slug": "mock-interview", "topic": "Help me"}
    assert client.post(f"{API}/app/bookings", headers=sh, json=base).status_code == 422  # no time at all
    assert client.post(f"{API}/app/bookings", headers=sh,
                       json={**base, "service_slug": "nope", "preferred_time": "x"}).status_code == 422
    for _ in range(3):
        assert client.post(f"{API}/app/bookings", headers=sh, json={**base, "preferred_time": "Sat"}).status_code == 201
    assert client.post(f"{API}/app/bookings", headers=sh, json={**base, "preferred_time": "Sat"}).status_code == 409
    # mentors can't book
    assert client.post(f"{API}/app/bookings", headers=world["mentor_h"],
                       json={**base, "preferred_time": "Sat"}).status_code == 403


def test_mentor_isolation_and_slot_rules(client, auth, world):
    sh = world["student_h"]
    b = client.post(f"{API}/app/bookings", headers=sh, json={
        "mentor_id": world["mentor"]["id"], "service_slug": "mock-interview",
        "preferred_time": "Sat", "topic": "Mock interview",
    }).json()
    other = client.post(f"{API}/mentors", headers=auth, json={"name": "Other", "is_public": True}).json()
    client.post(f"{API}/mentors/{other['id']}/account", headers=auth,
                json={"email": "other@x.com", "password": "mentor-pass"})
    oh = bearer(client.post(f"{API}/auth/login", json={"email": "other@x.com", "password": "mentor-pass"}).json()["access_token"])
    assert client.get(f"{API}/mentor/bookings/{b['id']}", headers=oh).status_code == 404
    assert client.post(f"{API}/mentor/bookings/{b['id']}/decline", headers=oh, json={}).status_code == 404
    # slots must be in the future and unique
    assert client.post(f"{API}/mentor/slots", headers=oh, json={"starts_at": in_days(-1)}).status_code == 422
    assert client.post(f"{API}/mentor/slots", headers=oh, json={"starts_at": in_days(2)}).status_code == 201
    assert client.post(f"{API}/mentor/slots", headers=oh, json={"starts_at": in_days(2)}).status_code == 409
    # another student can't see this booking
    h2 = bearer(client.post(f"{API}/app/register", json=student_payload(email="z@x.com")).json()["access_token"])
    assert client.get(f"{API}/app/bookings/{b['id']}", headers=h2).status_code == 404


def test_refund(client, auth, world):
    b = client.post(f"{API}/app/bookings", headers=world["student_h"], json={
        "mentor_id": world["mentor"]["id"], "service_slug": "mentoring-session",
        "slot_id": world["slot"]["id"], "topic": "Career advice",
    }).json()
    client.post(f"{API}/bookings/{b['id']}/payment", headers=auth,
                json={"amount_inr": 799, "paid_on": date.today().isoformat()})
    assert client.post(f"{API}/bookings/{b['id']}/refund", headers=auth,
                       json={"amount_inr": 900, "refunded_on": date.today().isoformat()}).status_code == 422
    r = client.post(f"{API}/bookings/{b['id']}/refund", headers=auth,
                    json={"amount_inr": 799, "refunded_on": date.today().isoformat()})
    assert r.json()["status"] == "cancelled" and r.json()["payment_status"] == "refunded"
    dash = client.get(f"{API}/dashboard?year={date.today().year}", headers=auth).json()
    assert dash["mentorship"]["revenue_this_month"] == 0
    assert client.get(f"{API}/public/mentors/{world['mentor']['id']}").json()["open_slots"]  # slot freed


def test_delete_account(client, world):
    sh = world["student_h"]
    b = client.post(f"{API}/app/bookings", headers=sh, json={
        "mentor_id": world["mentor"]["id"], "service_slug": "mock-interview",
        "slot_id": world["slot"]["id"], "topic": "Mock interview",
    }).json()
    assert client.post(f"{API}/app/me/delete", headers=sh, json={"password": "wrong"}).status_code == 400
    assert client.post(f"{API}/app/me/delete", headers=sh, json={"password": "student-pass"}).status_code == 204
    assert client.get(f"{API}/app/me", headers=sh).status_code == 401
    assert client.post(f"{API}/auth/login", json={"email": "asha@example.com", "password": "student-pass"}).status_code == 401
    # open request was cancelled and the slot freed; the email can sign up again
    assert client.get(f"{API}/public/mentors/{world['mentor']['id']}").json()["open_slots"]
    assert client.post(f"{API}/app/register", json=student_payload()).status_code == 201
    mentor_view = client.get(f"{API}/mentor/bookings?scope=all", headers=world["mentor_h"]).json()
    assert mentor_view[0]["id"] == b["id"] and mentor_view[0]["status"] == "cancelled"
    assert mentor_view[0]["student"]["name"] == "Deleted user"


def test_password_change(client, world):
    sh = world["student_h"]
    assert client.post(f"{API}/app/me/password", headers=sh,
                       json={"current_password": "nope", "new_password": "new-pass-123"}).status_code == 400
    assert client.post(f"{API}/app/me/password", headers=sh,
                       json={"current_password": "student-pass", "new_password": "new-pass-123"}).status_code == 204
    assert client.post(f"{API}/auth/login", json={"email": "asha@example.com", "password": "new-pass-123"}).status_code == 200


def test_mentor_edits_own_profile_not_prices(client, world):
    mh = world["mentor_h"]
    r = client.patch(f"{API}/app/me", headers=mh, json={"mentor": {
        "title": "Staff Engineer", "expertise": ["Backend"], "bio": "Updated", "accepting_bookings": False,
    }})
    assert r.status_code == 200
    assert r.json()["mentor"]["title"] == "Staff Engineer"
    assert r.json()["mentor"]["prices"] == {"mentoring-session": 799}
    detail = client.get(f"{API}/public/mentors/{world['mentor']['id']}").json()
    assert detail["accepting_bookings"] is False and detail["open_slots"] == []
