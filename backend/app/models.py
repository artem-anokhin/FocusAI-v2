from datetime import UTC, datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def now() -> datetime:
    return datetime.now(UTC)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True, index=True)
    auth_hash: Mapped[str] = mapped_column(String(255))  # argon2 of the client-derived auth key
    token_version: Mapped[int] = mapped_column(Integer, default=0)  # bump → every old token dies
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    backups: Mapped[list["Backup"]] = relationship(cascade="all, delete-orphan", passive_deletes=True)


class Backup(Base):
    """An encrypted copy of the device data. The server cannot read it."""

    __tablename__ = "backups"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    iv: Mapped[str] = mapped_column(String(32))
    ciphertext: Mapped[str] = mapped_column(Text)
    size: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Feedback(Base):
    """How an AI reply landed. No text and no link to a person."""

    __tablename__ = "feedback"

    id: Mapped[int] = mapped_column(primary_key=True)
    rating: Mapped[str] = mapped_column(String(4), index=True)
    reason: Mapped[str | None] = mapped_column(String(32))
    card_id: Mapped[str | None] = mapped_column(String(40))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, index=True)


class RateLimit(Base):
    """Fixed-window counters, kept in the database so every serverless instance sees them."""

    __tablename__ = "rate_limits"

    key: Mapped[str] = mapped_column(String(64), primary_key=True)  # sha256, never a raw IP or email
    window: Mapped[int] = mapped_column(Integer, primary_key=True)
    count: Mapped[int] = mapped_column(Integer, default=1)
