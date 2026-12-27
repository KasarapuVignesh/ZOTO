from datetime import date, timedelta

from app.services.dashboard import build_dashboard

API = "/api/v1"


def make_programme(client, auth, **over):
    body = {
        "slug": "one-month", "name": "One-month industry experience", "kind": "experience_month",
        "price_inr": 8499, "duration_label": "4 weeks", "summary": "Real project experience.",
        "syllabus": [{"title": "Week 1", "items": ["React", "FastAPI"]}],
        **over,
    }
    r = client.post(f"{API}/programmes", json=body, headers=auth)
    assert r.status_code == 201, r.text
    return r.json()


def make_batch(client, auth, programme_id, **over):
    start = date.today() + timedelta(days=10)
    body = {"programme_id": programme_id, "name": "Batch 1", "start_date": start.isoformat(),
            "end_date": (start + timedelta(days=27)).isoformat(), "capacity": 2, "total_sessions": 16, **over}
    r = client.post(f"{API}/batches", json=body, headers=auth)
    assert r.status_code == 201, r.text
    return r.json()


def application(programme_id, batch_id=None, **over):
    return {
        "name": "Riya Sharma", "email": "Riya@College.edu", "phone": "+91 98765 43210",
        "college": "PES University", "course": "B.Tech CSE", "year_of_study": "3rd year",
        "interests": ["Full-stack"], "skill_level": "beginner", "programme_id": programme_id,
        "batch_id": batch_id, "accept_terms": True, **over,
    }


def test_public_catalogue_shows_open_batches_and_seats(client, auth):
    p = make_programme(client, auth)
    make_batch(client, auth, p["id"])
    make_batch(client, auth, p["id"], name="Old", start_date="2020-01-01", end_date="2020-01-28")
    make_programme(client, auth, slug="hidden", is_active=False)

    data = client.get(f"{API}/public/programmes").json()
    assert [x["slug"] for x in data] == ["one-month"]
    batches = data[0]["upcoming_batches"]
    assert [b["name"] for b in batches] == ["Batch 1"]
    assert batches[0]["seats_left"] == 2
    assert "payment_link" not in data[0]  # internal fields stay private
    assert "session_link" not in batches[0]


def test_application_validation(client, auth):
    p = make_programme(client, auth)
    assert client.post(f"{API}/public/applications", json=application(p["id"], accept_terms=False)).status_code == 422
    assert client.post(f"{API}/public/applications", json=application(999)).status_code == 422
    other = make_programme(client, auth, slug="other")
    wrong_batch = make_batch(client, auth, other["id"])
    assert client.post(f"{API}/public/applications", json=application(p["id"], wrong_batch["id"])).status_code == 422
    # Honeypot: accepted silently, nothing stored.
    assert client.post(f"{API}/public/applications", json=application(p["id"], website="x")).status_code == 201
    assert client.get(f"{API}/enrolments", headers=auth).json()["total"] == 0


def test_full_student_journey_to_certificate(client, auth, db_session):
    p = make_programme(client, auth)
    b = make_batch(client, auth, p["id"])

    r = client.post(f"{API}/public/applications", json=application(p["id"], b["id"]))
    assert r.status_code == 201 and r.json()["reference"] == "ZS-0001"
    e = client.get(f"{API}/enrolments", headers=auth).json()["items"][0]
    assert e["status"] == "applied" and e["fee_inr"] == 8499 and e["email"] == "riya@college.edu"
    assert e["payment_status"] == "pending"
    eid = e["id"]

    # Confirm, then collect the fee in two parts -> enrolled automatically.
    client.patch(f"{API}/enrolments/{eid}", json={"status": "confirmed"}, headers=auth)
    pay = f"{API}/enrolments/{eid}/payments"
    assert client.post(pay, json={"amount_inr": 9000}, headers=auth).status_code == 422  # more than the fee
    assert client.post(pay, json={"amount_inr": 4000, "method": "UPI"}, headers=auth).json()["payment_status"] == "partial"
    e = client.post(pay, json={"amount_inr": 4499}, headers=auth).json()
    assert e["status"] == "enrolled" and e["payment_status"] == "paid" and e["balance_inr"] == 0

    # Not yet eligible: no attendance, no review.
    cert = f"{API}/enrolments/{eid}/certificate"
    r = client.post(cert, headers=auth)
    assert r.status_code == 422 and "Attendance" in r.json()["detail"]

    mentor = client.post(f"{API}/mentors", json={"name": "Arjun Rao", "expertise": ["React"], "is_public": True},
                         headers=auth).json()
    e = client.patch(f"{API}/enrolments/{eid}", headers=auth, json={
        "sessions_attended": 13, "mentor_id": mentor["id"], "project_url": "https://github.com/riya/shop",
    }).json()
    assert e["attendance_pct"] == 81.2 and e["review_status"] == "submitted" and e["mentor_name"] == "Arjun Rao"
    e = client.patch(f"{API}/enrolments/{eid}", headers=auth,
                     json={"review_status": "reviewed", "review_score": 55}).json()
    assert e["certificate_gaps"] == ["Score 55 (needs 60)"]
    e = client.patch(f"{API}/enrolments/{eid}", headers=auth, json={"review_score": 78, "feedback_rating": 5}).json()
    assert e["certificate_eligible"] is True

    e = client.post(cert, headers=auth).json()
    assert e["certificate_no"] == f"ZOTO-C-{date.today().year}-0001" and e["status"] == "completed"
    assert client.post(cert, headers=auth).status_code == 409

    # Programme fees count toward the programmes stream (invoiced = collected for upfront fees).
    with db_session() as db:
        dash = build_dashboard(db, date.today().year)
    programmes = next(s for s in dash.streams if s.stream == "programmes")
    assert programmes.invoiced == 8499 and programmes.collected == 8499
    assert dash.collected == 8499
    assert dash.students.applications_this_month == 1
    assert dash.students.paid_enrolments_this_month == 1
    assert dash.students.completion_rate == 1.0
    assert dash.students.avg_feedback == 5.0

    assert [m["name"] for m in client.get(f"{API}/public/mentors").json()] == ["Arjun Rao"]


def test_batch_capacity_enforced(client, auth):
    p = make_programme(client, auth)
    b = make_batch(client, auth, p["id"], capacity=1)
    client.post(f"{API}/public/applications", json=application(p["id"], b["id"]))
    client.post(f"{API}/public/applications", json=application(p["id"], b["id"], email="second@college.edu"))
    first, second = sorted(client.get(f"{API}/enrolments", headers=auth).json()["items"], key=lambda x: x["id"])

    assert client.patch(f"{API}/enrolments/{first['id']}", json={"status": "confirmed"}, headers=auth).status_code == 200
    r = client.patch(f"{API}/enrolments/{second['id']}", json={"status": "confirmed"}, headers=auth)
    assert r.status_code == 409
    # Full batch is reported publicly and blocks new applications to it.
    assert client.get(f"{API}/public/programmes").json()[0]["upcoming_batches"][0]["seats_left"] == 0
    r = client.post(f"{API}/public/applications", json=application(p["id"], b["id"], email="third@college.edu"))
    assert r.status_code == 409


def test_refund_reduces_revenue(client, auth, db_session):
    p = make_programme(client, auth, price_inr=1499, kind="training_week", slug="week")
    client.post(f"{API}/public/applications", json=application(p["id"]))
    eid = client.get(f"{API}/enrolments", headers=auth).json()["items"][0]["id"]
    client.post(f"{API}/enrolments/{eid}/payments", json={"amount_inr": 1499}, headers=auth)
    assert client.post(f"{API}/enrolments/{eid}/payments", json={"kind": "refund", "amount_inr": 2000},
                       headers=auth).status_code == 422
    e = client.post(f"{API}/enrolments/{eid}/payments", json={"kind": "refund", "amount_inr": 1499}, headers=auth).json()
    assert e["status"] == "refunded" and e["payment_status"] == "refunded"
    with db_session() as db:
        dash = build_dashboard(db, date.today().year)
    assert dash.invoiced == 0 and dash.collected == 0


def test_completion_requires_full_fee_and_services_get_no_certificate(client, auth):
    s = make_programme(client, auth, slug="mock", kind="service", price_inr=699, duration_label="45 min")
    client.post(f"{API}/public/applications", json=application(s["id"]))
    eid = client.get(f"{API}/enrolments", headers=auth).json()["items"][0]["id"]
    assert client.patch(f"{API}/enrolments/{eid}", json={"status": "completed"}, headers=auth).status_code == 422
    client.post(f"{API}/enrolments/{eid}/payments", json={"amount_inr": 699}, headers=auth)
    e = client.patch(f"{API}/enrolments/{eid}", json={"status": "completed"}, headers=auth).json()
    assert e["status"] == "completed"
    assert e["certificate_gaps"] == ["Single services do not include a certificate"]


def test_talent_interest_form(client, auth):
    body = {"role": "mentor", "name": "Kiran", "email": "Kiran@Example.com", "years_experience": 8,
            "expertise": "React, Node, system design"}
    assert client.post(f"{API}/public/talent", json=body).status_code == 201
    items = client.get(f"{API}/talent", headers=auth).json()
    assert items[0]["email"] == "kiran@example.com" and items[0]["status"] == "new"
    assert client.patch(f"{API}/talent/{items[0]['id']}", json={"status": "contacted"}, headers=auth).json()["status"] == "contacted"
    assert client.get(f"{API}/talent").status_code == 401
