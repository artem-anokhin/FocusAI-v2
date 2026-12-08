import os

# Tests use their own database; point TEST_DATABASE_URL at Postgres to run them there.
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL", "sqlite:///./test.db")
os.environ["JWT_SECRET"] = "test-secret-" + "x" * 40
os.environ["ADMIN_TOKEN"] = "test-admin"
os.environ["CRON_TOKEN"] = "test-cron"
os.environ["VAPID_PUBLIC_KEY"] = "test-public"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db import Base, engine  # noqa: E402
from app.main import app  # noqa: E402

KEY = "a" * 64


@pytest.fixture
def client():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with TestClient(app) as c:
        yield c
    Base.metadata.drop_all(engine)


@pytest.fixture
def auth(client):
    r = client.post(
        "/auth/register", json={"email": "a@example.com", "auth_key": KEY, "accept_privacy": True}
    )
    return {"authorization": f"Bearer {r.json()['access_token']}"}
