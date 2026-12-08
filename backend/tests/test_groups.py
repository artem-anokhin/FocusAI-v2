from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select

from app.db import SessionLocal
from app.models import Group, GroupMark

TODAY = datetime.now(UTC).date()


def head(r):
    return {"x-member-token": r.json()["member_token"]}


def test_friends_see_only_marked_days_and_nicknames(client):
    first = client.post("/groups")
    second = client.post("/groups/join", json={"code": first.json()["code"]})
    assert client.post("/groups/mark", json={"day": str(TODAY)}, headers=head(first)).status_code == 204
    rows = client.get(f"/groups/me?day={TODAY}", headers=head(second)).json()
    assert [(r["mascot"], r["me"], r["days"][-1]) for r in rows] == [
        ("Суслик", False, True),
        ("Ёжик", True, False),
    ]
    assert set(rows[0]) == {"mascot", "me", "days"}


def test_limits_and_access(client):
    code = client.post("/groups").json()["code"]
    codes = [client.post("/groups/join", json={"code": code}).status_code for _ in range(5)]
    assert codes == [201] * 4 + [409]
    assert client.post("/groups/join", json={"code": "A" * 16}).status_code == 404
    assert client.get(f"/groups/me?day={TODAY}", headers={"x-member-token": "nope"}).status_code == 401


def test_no_backdating_and_the_last_leaver_erases_the_group(client):
    me = head(client.post("/groups"))
    old = str(TODAY - timedelta(days=3))
    assert client.post("/groups/mark", json={"day": old}, headers=me).status_code == 422
    client.post("/groups/mark", json={"day": str(TODAY)}, headers=me)
    assert client.delete("/groups/me", headers=me).status_code == 204
    with SessionLocal() as db:
        assert db.scalar(select(func.count(Group.id))) == 0
        assert db.scalar(select(func.count(GroupMark.member_id))) == 0
