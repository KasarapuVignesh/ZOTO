"""Test setup.

Runs on in-memory SQLite by default. Set TEST_DATABASE_URL to a throwaway Postgres
database to run the same suite against Postgres (its tables are dropped and recreated).
"""

import os

os.environ.setdefault("ENVIRONMENT", "test")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import app
from app.models import User
from app.api.routes.mentorship import register_limiter
from app.services.rate_limit import enquiry_limiter

TEST_URL = os.environ.get("TEST_DATABASE_URL", "sqlite://")


@pytest.fixture()
def db_session():
    kwargs = {"connect_args": {"check_same_thread": False}, "poolclass": StaticPool} if TEST_URL.startswith("sqlite") else {}
    engine = create_engine(TEST_URL, **kwargs)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    yield Session
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture()
def client(db_session):
    def override():
        db = db_session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override
    enquiry_limiter.reset()
    register_limiter.reset()
    with db_session() as db:
        db.add(User(email="founder@zoto.com", full_name="Founder",
                    hashed_password=hash_password("secret-pass"), role="admin"))
        db.add(User(email="sales@zoto.com", full_name="Sales Rep",
                    hashed_password=hash_password("secret-pass"), role="sales"))
        db.commit()
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def _auth(client, email):
    r = client.post("/api/v1/auth/login", json={"email": email, "password": "secret-pass"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture()
def auth(client):
    return _auth(client, "founder@zoto.com")


@pytest.fixture()
def sales_auth(client):
    return _auth(client, "sales@zoto.com")
