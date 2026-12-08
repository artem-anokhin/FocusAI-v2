from datetime import timedelta

from sqlalchemy import func, select

from app.db import SessionLocal
from app.models import PilotDay, PilotMember

ADMIN = {"x-admin-token": "test-admin"}
PID = "0" * 32


def age(days: int):
    with SessionLocal() as db:
        member = db.scalar(select(PilotMember))
        member.joined -= timedelta(days=days)
        db.commit()


def test_retention_and_paired_scores(client):
    assert client.post("/pilot/join", json={"pid": PID}).status_code == 204
    assert client.post("/pilot/join", json={"pid": PID}).status_code == 204  # idempotent
    assert client.post("/pilot/score", json={"pid": PID, "phase": "start", "score": 40}).status_code == 204
    assert client.post("/pilot/score", json={"pid": PID, "phase": "end", "score": 60}).status_code == 409
    age(15)
    for _ in range(2):
        assert client.post("/pilot/day", json={"pid": PID}).status_code == 204
    assert client.post("/pilot/score", json={"pid": PID, "phase": "end", "score": 60}).status_code == 204
    p = client.get("/admin/stats", headers=ADMIN).json()["pilot"]
    assert p["members"] == 1 and p["paired"] == 1 and (p["who5_start"], p["who5_end"]) == (40, 60)
    assert p["retention"][2] == {"day": 14, "eligible": 1, "returned": 1}


def test_the_id_is_stored_hashed_and_withdrawal_erases(client):
    client.post("/pilot/join", json={"pid": PID})
    client.post("/pilot/day", json={"pid": PID})
    with SessionLocal() as db:
        assert db.scalar(select(PilotMember.pid_hash)) != PID
    assert client.delete(f"/pilot/{PID}").status_code == 204
    with SessionLocal() as db:
        assert db.scalar(select(func.count(PilotMember.id))) == 0
        assert db.scalar(select(func.count(PilotDay.member_id))) == 0


def test_unknown_id_and_bad_input(client):
    assert client.post("/pilot/day", json={"pid": PID}).status_code == 404
    assert client.post("/pilot/join", json={"pid": "my name"}).status_code == 422
    assert client.post("/pilot/score", json={"pid": PID, "phase": "start", "score": 101}).status_code == 422
