import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Group, GroupMark, GroupMember
from ..ratelimit import client_ip, hit
from ..schemas import Friend, JoinGroup, Mark, Membership

router = APIRouter(prefix="/groups", tags=["Напарник (без имён и переписки)"])

MASCOTS = ("Суслик", "Ёжик", "Лиса", "Сова", "Барс")  # also the size limit of a group


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def today():
    return datetime.now(UTC).date()


def member(x_member_token: str = Header(default=""), db: Session = Depends(get_db)) -> GroupMember:
    row = db.scalar(select(GroupMember).where(GroupMember.token_hash == digest(x_member_token)))
    if row is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Ты не в группе")
    return row


def enroll(db: Session, group: Group) -> str:
    taken = set(db.scalars(select(GroupMember.mascot).where(GroupMember.group_id == group.id)))
    free = [m for m in MASCOTS if m not in taken]
    if not free:
        raise HTTPException(status.HTTP_409_CONFLICT, "В группе уже пять человек")
    token = secrets.token_urlsafe(24)
    db.add(GroupMember(group_id=group.id, token_hash=digest(token), mascot=free[0]))
    db.commit()
    return token


@router.post("", response_model=Membership, status_code=status.HTTP_201_CREATED)
def create(request: Request, db: Session = Depends(get_db)) -> Membership:
    hit(db, "group-new", client_ip(request), limit=10, seconds=3600)
    code = secrets.token_urlsafe(12)
    group = Group(code_hash=digest(code))
    db.add(group)
    db.flush()
    return Membership(member_token=enroll(db, group), code=code)


@router.post("/join", response_model=Membership, status_code=status.HTTP_201_CREATED)
def join(body: JoinGroup, request: Request, db: Session = Depends(get_db)) -> Membership:
    hit(db, "group-join", client_ip(request), limit=20, seconds=3600)
    group = db.scalar(select(Group).where(Group.code_hash == digest(body.code)))
    if group is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Приглашение не найдено")
    return Membership(member_token=enroll(db, group), code=body.code)


@router.post("/mark", status_code=status.HTTP_204_NO_CONTENT)
def mark(body: Mark, me: GroupMember = Depends(member), db: Session = Depends(get_db)) -> None:
    # The phone's date may differ from the server's by a day either way, never more.
    if abs((body.day - today()).days) > 1:
        raise HTTPException(422, "Можно отметить только сегодняшний день")
    if db.get(GroupMark, (me.id, body.day)) is None:
        db.add(GroupMark(member_id=me.id, day=body.day))
        db.commit()


@router.get("/me", response_model=list[Friend])
def week(until: Mark = Depends(), me: GroupMember = Depends(member), db: Session = Depends(get_db)):
    days = [until.day - timedelta(days=6 - i) for i in range(7)]
    mates = db.scalars(
        select(GroupMember).where(GroupMember.group_id == me.group_id).order_by(GroupMember.id)
    ).all()
    marks = set(
        db.execute(
            select(GroupMark.member_id, GroupMark.day).where(
                GroupMark.member_id.in_([m.id for m in mates]), GroupMark.day >= days[0]
            )
        ).all()
    )
    return [Friend(mascot=m.mascot, me=m.id == me.id, days=[(m.id, d) in marks for d in days]) for m in mates]


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def leave(me: GroupMember = Depends(member), db: Session = Depends(get_db)) -> None:
    group_id = me.group_id
    db.execute(delete(GroupMember).where(GroupMember.id == me.id))
    if not db.scalar(select(func.count(GroupMember.id)).where(GroupMember.group_id == group_id)):
        db.execute(delete(Group).where(Group.id == group_id))
    db.commit()
