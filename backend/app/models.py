from datetime import UTC, date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, Integer, String, Text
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


class PilotMember(Base):
    """A volunteer in the pilot, known only by a hash of a random id made on their phone."""

    __tablename__ = "pilot_members"

    id: Mapped[int] = mapped_column(primary_key=True)
    pid_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    joined: Mapped[date] = mapped_column(Date)


class PilotDay(Base):
    """A day (counted from joining) on which the volunteer opened the app."""

    __tablename__ = "pilot_days"

    member_id: Mapped[int] = mapped_column(
        ForeignKey("pilot_members.id", ondelete="CASCADE"), primary_key=True
    )
    day: Mapped[int] = mapped_column(Integer, primary_key=True)


class PilotScore(Base):
    """WHO-5 total (0-100) at the start and two weeks later. Answers themselves stay on the phone."""

    __tablename__ = "pilot_scores"

    member_id: Mapped[int] = mapped_column(
        ForeignKey("pilot_members.id", ondelete="CASCADE"), primary_key=True
    )
    phase: Mapped[str] = mapped_column(String(5), primary_key=True)
    score: Mapped[int] = mapped_column(Integer)


class PushSubscription(Base):
    """Where to deliver the evening reminder. Holds no name, account or content."""

    __tablename__ = "push_subscriptions"

    id: Mapped[int] = mapped_column(primary_key=True)
    endpoint: Mapped[str] = mapped_column(String(600), unique=True)
    p256dh: Mapped[str] = mapped_column(String(120))
    auth: Mapped[str] = mapped_column(String(48))
    hour_utc: Mapped[int] = mapped_column(Integer, index=True)
    last_sent: Mapped[date | None] = mapped_column(Date)


class Group(Base):
    """A few people who see only each other's marked days. Joined by an invite code."""

    __tablename__ = "groups"

    id: Mapped[int] = mapped_column(primary_key=True)
    code_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)


class GroupMember(Base):
    __tablename__ = "group_members"

    id: Mapped[int] = mapped_column(primary_key=True)
    group_id: Mapped[int] = mapped_column(ForeignKey("groups.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    mascot: Mapped[str] = mapped_column(String(16))  # a nickname from a fixed list: no free text


class GroupMark(Base):
    __tablename__ = "group_marks"

    member_id: Mapped[int] = mapped_column(
        ForeignKey("group_members.id", ondelete="CASCADE"), primary_key=True
    )
    day: Mapped[date] = mapped_column(Date, primary_key=True)
