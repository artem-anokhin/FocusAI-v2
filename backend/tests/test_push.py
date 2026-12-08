from datetime import UTC, datetime

import pytest
from pywebpush import WebPushException

from app.routers import push

CRON = {"x-cron-token": "test-cron"}
SUB = {
    "endpoint": "https://fcm.googleapis.com/fcm/send/abc",
    "keys": {"p256dh": "p" * 80, "auth": "a" * 22},
    "hour_utc": 15,
}


@pytest.fixture
def outbox(monkeypatch):
    sent = []
    monkeypatch.setattr(push, "webpush", lambda **kw: sent.append(kw["subscription_info"]["endpoint"]))
    return sent


def at(monkeypatch, hour, day=9):
    monkeypatch.setattr(push, "now", lambda: datetime(2026, 12, day, hour, 5, tzinfo=UTC))


def test_sends_once_per_day_within_the_window(client, outbox, monkeypatch):
    assert client.post("/push/subscribe", json=SUB).status_code == 204
    for hour, expected in [(14, 0), (17, 1), (18, 1), (23, 1)]:
        at(monkeypatch, hour)
        client.post("/push/send-due", headers=CRON)
        assert len(outbox) == expected, hour
    at(monkeypatch, 15, day=10)
    assert client.post("/push/send-due", headers=CRON).json()["sent"] == 1


@pytest.mark.parametrize(
    "endpoint",
    [
        "http://fcm.googleapis.com/x",
        "https://169.254.169.254/x",
        "https://evilpush.apple.com.attacker.io/x",
        "https://fcm.googleapis.com:8443/x",
        "https://user@fcm.googleapis.com/x",
    ],
)
def test_only_real_push_services(client, endpoint):
    assert client.post("/push/subscribe", json={**SUB, "endpoint": endpoint}).status_code == 422


def test_dead_subscriptions_are_removed_and_cron_is_protected(client, monkeypatch):
    client.post("/push/subscribe", json=SUB)
    assert client.post("/push/send-due").status_code == 403

    class Gone:
        status_code = 410

    def fail(**_):
        raise WebPushException("gone", response=Gone())

    monkeypatch.setattr(push, "webpush", fail)
    at(monkeypatch, 15)
    assert client.post("/push/send-due", headers=CRON).json() == {"sent": 0, "removed": 1, "failed": 0}


def test_unsubscribe(client, outbox, monkeypatch):
    client.post("/push/subscribe", json=SUB)
    assert client.post("/push/unsubscribe", json={"endpoint": SUB["endpoint"]}).status_code == 204
    at(monkeypatch, 15)
    assert client.post("/push/send-due", headers=CRON).json()["sent"] == 0
