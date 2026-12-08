from conftest import KEY
from sqlalchemy import func, select

from app.config import get_settings
from app.db import SessionLocal
from app.models import Backup

COPY = {"iv": "AAAAAAAAAAAAAAAA", "ciphertext": "c2VjcmV0LWJ5dGVzLWhlcmUtMTIzNDU2"}


def other_user(client):
    r = client.post(
        "/auth/register", json={"email": "b@example.com", "auth_key": KEY, "accept_privacy": True}
    )
    return {"authorization": f"Bearer {r.json()['access_token']}"}


def count():
    with SessionLocal() as db:
        return db.scalar(select(func.count(Backup.id)))


def test_save_and_restore(client, auth):
    assert client.get("/backups/latest", headers=auth).status_code == 404
    assert client.post("/backups", json=COPY, headers=auth).status_code == 201
    got = client.get("/backups/latest", headers=auth).json()
    assert (got["iv"], got["ciphertext"]) == (COPY["iv"], COPY["ciphertext"])


def test_only_the_newest_copies_are_kept(client, auth):
    ids = [client.post("/backups", json=COPY, headers=auth).json()["id"] for _ in range(7)]
    kept = [b["id"] for b in client.get("/backups", headers=auth).json()]
    assert kept == ids[::-1][: get_settings().backups_kept]


def test_users_never_see_each_others_copies(client, auth):
    client.post("/backups", json=COPY, headers=auth)
    other = other_user(client)
    assert client.get("/backups/latest", headers=other).status_code == 404
    assert client.get("/backups", headers=other).json() == []


def test_deleting_the_account_removes_every_copy(client, auth):
    client.post("/backups", json=COPY, headers=auth)
    assert client.delete("/auth/me", headers=auth).status_code == 204
    assert count() == 0
    assert client.get("/backups/latest", headers=auth).status_code == 401


def test_rejects_plain_json_and_oversize(client, auth):
    assert (
        client.post("/backups", json={**COPY, "ciphertext": '{"notes": []}'}, headers=auth).status_code == 422
    )
    big = {**COPY, "ciphertext": "A" * (get_settings().max_backup_bytes + 4)}
    assert client.post("/backups", json=big, headers=auth).status_code == 413
    assert count() == 0
