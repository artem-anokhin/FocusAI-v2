import json
import secrets
from datetime import UTC, datetime, timedelta
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pywebpush import WebPushException, webpush
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import get_db
from ..models import PushSubscription
from ..ratelimit import client_ip, hit
from ..schemas import Subscribe, Unsubscribe

router = APIRouter(prefix="/push", tags=["Напоминания"])

# The server calls whatever address a browser hands in, so only real push services are accepted.
PUSH_HOSTS = ("fcm.googleapis.com", ".push.services.mozilla.com", ".push.apple.com", ".notify.windows.com")
LATE_HOURS = 3  # the free scheduler can run late; still deliver within this window


def allowed(endpoint: str) -> bool:
    url = urlsplit(endpoint)
    host = url.hostname or ""
    if url.scheme != "https" or url.port not in (None, 443) or url.username:
        return False
    return any(host == h or (h.startswith(".") and host.endswith(h)) for h in PUSH_HOSTS)


@router.get("/key")
def key() -> dict[str, str]:
    public = get_settings().vapid_public_key
    if not public:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Напоминания не настроены")
    return {"public_key": public}


@router.post("/subscribe", status_code=status.HTTP_204_NO_CONTENT)
def subscribe(body: Subscribe, request: Request, db: Session = Depends(get_db)) -> None:
    hit(db, "push", client_ip(request), limit=30, seconds=3600)
    if not allowed(body.endpoint):
        raise HTTPException(422, "Неизвестный сервис уведомлений")
    row = db.scalar(select(PushSubscription).where(PushSubscription.endpoint == body.endpoint))
    if row is None:
        row = PushSubscription(endpoint=body.endpoint)
        db.add(row)
    row.p256dh, row.auth, row.hour_utc = body.keys.p256dh, body.keys.auth, body.hour_utc
    db.commit()


@router.post("/unsubscribe", status_code=status.HTTP_204_NO_CONTENT)
def unsubscribe(body: Unsubscribe, db: Session = Depends(get_db)) -> None:
    db.execute(delete(PushSubscription).where(PushSubscription.endpoint == body.endpoint))
    db.commit()


def now() -> datetime:
    return datetime.now(UTC)


@router.post("/send-due")
def send_due(x_cron_token: str = Header(default=""), db: Session = Depends(get_db)) -> dict[str, int]:
    s = get_settings()
    if not s.cron_token or not secrets.compare_digest(x_cron_token.encode(), s.cron_token.encode()):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Нет доступа")
    moment = now()
    sent = removed = failed = 0
    for row in db.scalars(select(PushSubscription)).all():
        late = (moment.hour - row.hour_utc) % 24
        slot = (moment - timedelta(hours=late)).date()
        if late > LATE_HOURS or row.last_sent == slot:
            continue
        try:
            webpush(
                subscription_info={
                    "endpoint": row.endpoint,
                    "keys": {"p256dh": row.p256dh, "auth": row.auth},
                },
                data=json.dumps({"title": "FocusAI", "body": "Минутка: как прошёл день?"}),
                vapid_private_key=s.vapid_private_key,
                vapid_claims={"sub": s.vapid_contact},
                ttl=3600,
                timeout=10,
            )
            row.last_sent = slot
            sent += 1
        except WebPushException as exc:
            if exc.response is not None and exc.response.status_code in (404, 410):
                db.delete(row)  # the browser dropped this subscription
                removed += 1
            else:
                failed += 1
        db.commit()
    return {"sent": sent, "removed": removed, "failed": failed}
