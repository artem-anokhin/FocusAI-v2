from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import User
from ..ratelimit import client_ip, hit
from ..schemas import Login, Me, Register, Token
from ..security import DUMMY_HASH, current_user, hasher, make_token, verify

router = APIRouter(prefix="/auth", tags=["Аккаунт"])


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(body: Register, request: Request, db: Session = Depends(get_db)) -> Token:
    hit(db, "register", client_ip(request), limit=10, seconds=3600)
    user = User(email=body.email.lower(), auth_hash=hasher.hash(body.auth_key))
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Такой email уже зарегистрирован") from exc
    return Token(access_token=make_token(user))


@router.post("/login", response_model=Token)
def login(body: Login, request: Request, db: Session = Depends(get_db)) -> Token:
    email = body.email.lower()
    hit(db, "login-ip", client_ip(request), limit=30, seconds=900)
    hit(db, "login-email", email, limit=10, seconds=900)
    user = db.scalar(select(User).where(User.email == email))
    ok = verify(user.auth_hash if user else DUMMY_HASH, body.auth_key)
    if user is None or not ok:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Неверный email или пароль")
    return Token(access_token=make_token(user))


@router.get("/me", response_model=Me)
def me(user: User = Depends(current_user)) -> User:
    return user


@router.post("/logout-everywhere", status_code=status.HTTP_204_NO_CONTENT)
def logout_everywhere(user: User = Depends(current_user), db: Session = Depends(get_db)) -> None:
    user.token_version += 1
    db.commit()


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(user: User = Depends(current_user), db: Session = Depends(get_db)) -> None:
    """Removes the account and every backup. There is no soft delete."""
    db.delete(user)
    db.commit()
