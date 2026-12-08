import hashlib
import time

from fastapi import HTTPException, Request, status
from sqlalchemy import delete, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .models import RateLimit


def client_ip(request: Request) -> str:
    # Vercel puts the real client first in x-forwarded-for and overwrites what the client sent.
    forwarded = request.headers.get("x-forwarded-for", "")
    return forwarded.split(",")[0].strip() or (request.client.host if request.client else "unknown")


def hit(db: Session, scope: str, who: str, limit: int, seconds: int) -> None:
    """Count one attempt; raise 429 once the window is full."""
    key = hashlib.sha256(f"{scope}:{who}".encode()).hexdigest()
    window = int(time.time() // seconds)
    where = (RateLimit.key == key, RateLimit.window == window)
    bump = update(RateLimit).where(*where).values(count=RateLimit.count + 1).returning(RateLimit.count)
    count = db.execute(bump).scalar()
    if count is None:
        try:
            db.execute(delete(RateLimit).where(RateLimit.key == key, RateLimit.window < window))
            db.add(RateLimit(key=key, window=window, count=1))
            db.commit()
            return
        except IntegrityError:  # another request created the row first
            db.rollback()
            count = db.execute(bump).scalar()
    db.commit()
    if count and count > limit:
        retry = str(seconds - int(time.time() % seconds))
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS, "Слишком много попыток", {"Retry-After": retry}
        )
