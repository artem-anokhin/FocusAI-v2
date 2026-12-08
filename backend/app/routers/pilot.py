import hashlib
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import PilotDay, PilotMember, PilotScore
from ..ratelimit import client_ip, hit
from ..schemas import PilotId, PilotScoreIn

router = APIRouter(prefix="/pilot", tags=["Пилот (анонимные замеры, только по согласию)"])

END_AFTER_DAYS = 14


def today():
    return datetime.now(UTC).date()


def digest(pid: str) -> str:
    return hashlib.sha256(pid.encode()).hexdigest()


def find(db: Session, pid: str) -> PilotMember | None:
    return db.scalar(select(PilotMember).where(PilotMember.pid_hash == digest(pid)))


def member_or_404(db: Session, pid: str) -> PilotMember:
    member = find(db, pid)
    if member is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Участник не найден")
    return member


def insert(db: Session, row) -> None:
    """Insert once; a repeat of the same row is not an error."""
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()


@router.post("/join", status_code=status.HTTP_204_NO_CONTENT)
def join(body: PilotId, request: Request, db: Session = Depends(get_db)) -> None:
    hit(db, "pilot-join", client_ip(request), limit=60, seconds=3600)
    if find(db, body.pid) is None:
        insert(db, PilotMember(pid_hash=digest(body.pid), joined=today()))


@router.post("/day", status_code=status.HTTP_204_NO_CONTENT)
def opened(body: PilotId, request: Request, db: Session = Depends(get_db)) -> None:
    hit(db, "pilot-day", client_ip(request), limit=600, seconds=3600)
    member = member_or_404(db, body.pid)
    day = (today() - member.joined).days
    if db.get(PilotDay, (member.id, day)) is None:
        insert(db, PilotDay(member_id=member.id, day=day))


@router.post("/score", status_code=status.HTTP_204_NO_CONTENT)
def score(body: PilotScoreIn, request: Request, db: Session = Depends(get_db)) -> None:
    hit(db, "pilot-score", client_ip(request), limit=120, seconds=3600)
    member = member_or_404(db, body.pid)
    if body.phase == "end" and (today() - member.joined).days < END_AFTER_DAYS:
        raise HTTPException(status.HTTP_409_CONFLICT, "Второй замер — через две недели")
    if db.get(PilotScore, (member.id, body.phase)) is None:
        insert(db, PilotScore(member_id=member.id, phase=body.phase, score=body.score))


@router.delete("/{pid}", status_code=status.HTTP_204_NO_CONTENT)
def withdraw(pid: str, db: Session = Depends(get_db)) -> None:
    """Leaving the pilot removes everything recorded for this id."""
    db.execute(delete(PilotMember).where(PilotMember.pid_hash == digest(pid)))
    db.commit()
