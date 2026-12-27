from datetime import date, timedelta

from app.services.dashboard import build_dashboard

API = "/api/v1"

ENQUIRY = {
    "name": "Asha Rao",
    "company": "Acme Ltd",
    "email": "Asha@Acme.com",
    "country": "United Kingdom",
    "service": "dedicated_team",
    "roles_needed": ["Backend developer"],
    "team_size": 2,
    "project_description": "Need two backend developers for six months.",
    "budget_range": "Monthly engagement",
    "timeline": "Within 1 month",
}


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_options_lists_services(client):
    data = client.get(f"{API}/public/options").json()
    assert {s["value"] for s in data["services"]} >= {"software_development", "dedicated_team"}
    assert "India" in data["countries"]


def test_enquiry_creates_new_lead(client, auth):
    r = client.post(f"{API}/public/enquiries", json=ENQUIRY)
    assert r.status_code == 201
    assert r.json()["reference"] == "ZT-0001"

    leads = client.get(f"{API}/leads", headers=auth).json()
    assert leads["total"] == 1
    lead = leads["items"][0]
    assert lead["stage"] == "new"
    assert lead["email"] == "asha@acme.com"
    assert lead["source"] == "website"


def test_enquiry_validation_and_honeypot(client, auth):
    bad = {**ENQUIRY, "email": "not-an-email"}
    assert client.post(f"{API}/public/enquiries", json=bad).status_code == 422

    bot = {**ENQUIRY, "website": "http://spam.example"}
    assert client.post(f"{API}/public/enquiries", json=bot).status_code == 201
    assert client.get(f"{API}/leads", headers=auth).json()["total"] == 0


def test_enquiry_rate_limited(client):
    for _ in range(10):
        assert client.post(f"{API}/public/enquiries", json=ENQUIRY).status_code == 201
    assert client.post(f"{API}/public/enquiries", json=ENQUIRY).status_code == 429


def test_admin_endpoints_require_auth(client):
    assert client.get(f"{API}/leads").status_code == 401
    assert client.get(f"{API}/dashboard").status_code == 401
    bad = {"Authorization": "Bearer garbage"}
    assert client.get(f"{API}/leads", headers=bad).status_code == 401


def test_login_rejects_wrong_password(client):
    r = client.post(f"{API}/auth/login", json={"email": "founder@zoto.com", "password": "nope"})
    assert r.status_code == 401


def test_only_admin_can_create_users_and_targets(client, sales_auth, auth):
    user = {"email": "dev@zoto.com", "full_name": "Dev", "password": "longenough", "role": "delivery"}
    assert client.post(f"{API}/auth/users", json=user, headers=sales_auth).status_code == 403
    assert client.post(f"{API}/auth/users", json=user, headers=auth).status_code == 201
    targets = {"projects": 1, "dedicated": 1, "programmes": 1}
    assert client.put(f"{API}/targets/2027", json=targets, headers=sales_auth).status_code == 403


def test_stage_changes_are_logged(client, auth):
    client.post(f"{API}/public/enquiries", json=ENQUIRY)
    lead_id = client.get(f"{API}/leads", headers=auth).json()["items"][0]["id"]

    # Logging a call on a new lead moves it to contacted.
    r = client.post(f"{API}/leads/{lead_id}/activities", json={"kind": "call", "body": "Intro call"}, headers=auth)
    assert r.status_code == 201
    r = client.patch(f"{API}/leads/{lead_id}", json={"stage": "proposal_sent", "estimated_value_inr": 600000},
                     headers=auth)
    detail = r.json()
    assert detail["stage"] == "proposal_sent"
    assert detail["estimated_value_inr"] == 600000
    stages = [a["to_stage"] for a in detail["activities"] if a["kind"] == "stage_change"]
    assert stages == ["proposal_sent", "contacted"]


def test_full_revenue_flow_updates_dashboard(client, auth):
    year = date.today().year
    client.post(f"{API}/public/enquiries", json=ENQUIRY)
    lead_id = client.get(f"{API}/leads", headers=auth).json()["items"][0]["id"]

    r = client.post(f"{API}/leads/{lead_id}/convert", headers=auth, json={
        "billing_currency": "GBP",
        "engagement_title": "Dedicated backend squad",
        "engagement_type": "dedicated_squad",
        "monthly_value_inr": 400000,
    })
    assert r.status_code == 200, r.text
    lead = r.json()
    assert lead["stage"] == "won" and lead["client_id"]
    # Converting twice is refused.
    assert client.post(f"{API}/leads/{lead_id}/convert", json={}, headers=auth).status_code == 409

    engagement = client.get(f"{API}/engagements", headers=auth).json()[0]
    assert engagement["client_name"] == "Acme Ltd"

    # Invoice in GBP at 105 INR/GBP: 4000 GBP = 4,20,000 INR.
    today = date.today()
    r = client.post(f"{API}/invoices", headers=auth, json={
        "client_id": lead["client_id"],
        "engagement_id": engagement["id"],
        "issue_date": today.isoformat(),
        "due_date": (today + timedelta(days=15)).isoformat(),
        "currency": "GBP",
        "fx_rate_to_inr": 105,
        "amount": 4000,
    })
    assert r.status_code == 201, r.text
    invoice = r.json()
    assert invoice["number"] == f"ZOTO-{today.year}-0001"
    assert invoice["amount_inr"] == 420000

    # Overpayment refused; partial then full payment.
    pay = f"{API}/invoices/{invoice['id']}/payments"
    assert client.post(pay, json={"amount": 5000}, headers=auth).status_code == 422
    assert client.post(pay, json={"amount": 1000}, headers=auth).json()["status"] == "sent"
    final = client.post(pay, json={"amount": 3000, "method": "Wise"}, headers=auth).json()
    assert final["status"] == "paid" and final["balance"] == 0 and len(final["payments"]) == 2

    dash = client.get(f"{API}/dashboard?year={year}", headers=auth).json()
    assert dash["invoiced"] == 420000
    assert dash["collected"] == 420000
    assert dash["outstanding"] == 0
    assert dash["mrr"] == 400000
    dedicated = next(s for s in dash["streams"] if s["stream"] == "dedicated")
    assert dedicated["invoiced"] == 420000
    assert dash["pipeline_by_stage"]["won"] == 1
    assert dash["win_rate"] == 1.0
    assert dash["funnel_this_month"]["leads"] == 1
    assert dash["funnel_this_month"]["won"] == 1
    assert dash["active_clients"] == 1


def test_invoice_rules(client, auth):
    c1 = client.post(f"{API}/clients", json={"name": "One"}, headers=auth).json()
    c2 = client.post(f"{API}/clients", json={"name": "Two"}, headers=auth).json()
    eng = client.post(f"{API}/engagements", headers=auth, json={
        "client_id": c2["id"], "title": "Site", "type": "fixed_price", "contract_value_inr": 250000,
    }).json()
    base = {"client_id": c1["id"], "issue_date": "2027-02-01", "due_date": "2027-02-15", "amount": 100000}

    # Engagement must belong to the same client.
    assert client.post(f"{API}/invoices", json={**base, "engagement_id": eng["id"]}, headers=auth).status_code == 422
    # Due date before issue date.
    assert client.post(f"{API}/invoices", json={**base, "due_date": "2027-01-01"}, headers=auth).status_code == 422
    # INR invoices ignore a stray FX rate.
    inv = client.post(f"{API}/invoices", json={**base, "fx_rate_to_inr": 80}, headers=auth).json()
    assert inv["amount_inr"] == 100000
    # Sent invoices can't be deleted; clients with invoices can't be deleted.
    assert client.delete(f"{API}/invoices/{inv['id']}", headers=auth).status_code == 409
    assert client.delete(f"{API}/clients/{c1['id']}", headers=auth).status_code == 409
    # Numbering continues within the year.
    inv2 = client.post(f"{API}/invoices", json=base, headers=auth).json()
    assert inv2["number"] == "ZOTO-2027-0002"


def test_void_invoice_excluded_from_revenue(client, auth, db_session):
    c = client.post(f"{API}/clients", json={"name": "Voidco"}, headers=auth).json()
    inv = client.post(f"{API}/invoices", headers=auth, json={
        "client_id": c["id"], "issue_date": "2027-03-01", "due_date": "2027-03-10", "amount": 50000,
    }).json()
    client.patch(f"{API}/invoices/{inv['id']}", json={"status": "void"}, headers=auth)
    with db_session() as db:
        dash = build_dashboard(db, 2027, today=date(2027, 6, 1))
    assert dash.invoiced == 0
    assert dash.outstanding == 0


def test_dashboard_pace_and_overdue(client, auth, db_session):
    c = client.post(f"{API}/clients", json={"name": "Paceco"}, headers=auth).json()
    client.post(f"{API}/invoices", headers=auth, json={
        "client_id": c["id"], "issue_date": "2027-01-10", "due_date": "2027-01-25", "amount": 1000000,
    })
    with db_session() as db:
        dash = build_dashboard(db, 2027, today=date(2027, 7, 1))
    assert dash.target_total == 5_000_000
    assert dash.progress_pct == 20.0
    assert dash.overdue == 1_000_000
    # 40 lakh remaining over 6 months (Jul-Dec).
    assert round(dash.required_monthly_run_rate) == 666667
    # Ramped plan: 10% by March, 30% by June, 60% by September, 100% by December.
    assert [round(dash.months[m].cumulative_target) for m in (2, 5, 8, 11)] == [
        500_000, 1_500_000, 3_000_000, 5_000_000]
    # 1 July: just past the 30% June milestone.
    assert 30.0 <= dash.expected_pct_by_today < 31.0


def test_targets_can_be_changed(client, auth):
    r = client.put(f"{API}/targets/2027", headers=auth,
                   json={"projects": 1500000, "dedicated": 3000000, "programmes": 500000})
    assert r.json()["total"] == 5000000
    assert client.get(f"{API}/targets/2027", headers=auth).json()["dedicated"] == 3000000


def test_portfolio_publishing(client, auth):
    item = {"slug": "demo-crm", "title": "Demo CRM", "summary": "A demo", "is_published": False}
    created = client.post(f"{API}/content/portfolio", json=item, headers=auth).json()
    assert created["kind"] == "demo"  # demo label is the default
    assert client.get(f"{API}/public/portfolio").json() == []
    assert client.post(f"{API}/content/portfolio", json=item, headers=auth).status_code == 409

    client.put(f"{API}/content/portfolio/{created['id']}", json={**item, "is_published": True}, headers=auth)
    assert [p["slug"] for p in client.get(f"{API}/public/portfolio").json()] == ["demo-crm"]
    assert client.get(f"{API}/public/portfolio/demo-crm").status_code == 200
    assert client.get(f"{API}/public/portfolio/missing").status_code == 404


def test_lead_search_and_filters(client, auth):
    client.post(f"{API}/public/enquiries", json=ENQUIRY)
    client.post(f"{API}/leads", headers=auth, json={
        "name": "Ravi", "company": "Globex", "email": "ravi@globex.io", "service": "software_development",
        "source": "linkedin", "follow_up_date": "2020-01-01",
    })
    assert client.get(f"{API}/leads?q=globex", headers=auth).json()["total"] == 1
    assert client.get(f"{API}/leads?service=dedicated_team", headers=auth).json()["total"] == 1
    assert client.get(f"{API}/leads?follow_up_due=true", headers=auth).json()["total"] == 1
