import jwt
from conftest import KEY
from sqlalchemy import select

from app.db import SessionLocal
from app.models import User

NEW = {"email": "New@Example.com", "auth_key": KEY, "accept_privacy": True}


def test_register_then_login_is_case_insensitive(client):
    assert client.post("/auth/register", json=NEW).status_code == 201
    r = client.post("/auth/login", json={"email": "new@example.com", "auth_key": KEY})
    assert r.status_code == 200 and r.json()["token_type"] == "bearer"


def test_key_is_stored_only_hashed(client, auth):
    with SessionLocal() as db:
        user = db.scalar(select(User))
    assert user.auth_hash.startswith("$argon2") and KEY not in user.auth_hash


def test_consent_and_key_format_are_required(client):
    assert client.post("/auth/register", json={**NEW, "accept_privacy": False}).status_code == 422
    assert client.post("/auth/register", json={**NEW, "auth_key": "password123"}).status_code == 422


def test_duplicate_email(client, auth):
    r = client.post(
        "/auth/register", json={"email": "A@example.com", "auth_key": KEY, "accept_privacy": True}
    )
    assert r.status_code == 409


def test_wrong_key_and_unknown_email_look_the_same(client, auth):
    wrong = client.post("/auth/login", json={"email": "a@example.com", "auth_key": "b" * 64})
    unknown = client.post("/auth/login", json={"email": "no@example.com", "auth_key": KEY})
    assert (wrong.status_code, wrong.json()) == (unknown.status_code, unknown.json()) == (401, wrong.json())


def test_login_attempts_are_limited(client, auth):
    body = {"email": "a@example.com", "auth_key": "b" * 64}
    codes = [client.post("/auth/login", json=body).status_code for _ in range(11)]
    assert codes[:10] == [401] * 10 and codes[10] == 429


def test_protected_routes_reject_missing_and_forged_tokens(client, auth):
    forged = jwt.encode(
        {"sub": "1", "ver": 0, "exp": 9999999999}, "another-secret-" + "y" * 30, algorithm="HS256"
    )
    assert client.get("/auth/me").status_code == 401
    assert client.get("/auth/me", headers={"authorization": f"Bearer {forged}"}).status_code == 401
    assert client.get("/auth/me", headers=auth).json()["email"] == "a@example.com"


def test_logout_everywhere_kills_old_tokens(client, auth):
    assert client.post("/auth/logout-everywhere", headers=auth).status_code == 204
    assert client.get("/auth/me", headers=auth).status_code == 401
