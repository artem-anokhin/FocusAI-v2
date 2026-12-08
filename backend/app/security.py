from datetime import UTC, datetime, timedelta

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .config import get_settings
from .db import get_db
from .models import User

hasher = PasswordHasher()
# Verified against when the email is unknown, so timing does not reveal who is registered.
DUMMY_HASH = hasher.hash("0" * 64)
bearer = HTTPBearer(auto_error=False)


def verify(stored: str, auth_key: str) -> bool:
    try:
        return hasher.verify(stored, auth_key)
    except (VerificationError, InvalidHashError):
        return False


def make_token(user: User) -> str:
    s = get_settings()
    payload = {
        "sub": str(user.id),
        "ver": user.token_version,
        "exp": datetime.now(UTC) + timedelta(days=s.token_days),
    }
    return jwt.encode(payload, s.jwt_secret, algorithm="HS256")


def current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)
) -> User:
    error = HTTPException(status.HTTP_401_UNAUTHORIZED, "Нужно войти заново", {"WWW-Authenticate": "Bearer"})
    if creds is None:
        raise error
    try:
        data = jwt.decode(
            creds.credentials,
            get_settings().jwt_secret,
            algorithms=["HS256"],
            options={"require": ["exp", "sub"]},
        )
        user = db.get(User, int(data["sub"]))
    except (jwt.PyJWTError, ValueError) as exc:
        raise error from exc
    if user is None or data.get("ver") != user.token_version:
        raise error
    return user
