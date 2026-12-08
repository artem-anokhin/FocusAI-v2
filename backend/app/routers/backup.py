from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import get_db
from ..models import Backup, User
from ..ratelimit import hit
from ..schemas import BackupIn, BackupMeta, BackupOut
from ..security import current_user

router = APIRouter(prefix="/backups", tags=["Резервная копия"])

NEWEST = (Backup.created_at.desc(), Backup.id.desc())


@router.post("", response_model=BackupMeta, status_code=status.HTTP_201_CREATED)
def create(body: BackupIn, user: User = Depends(current_user), db: Session = Depends(get_db)) -> Backup:
    s = get_settings()
    size = len(body.ciphertext)
    if size > s.max_backup_bytes:
        raise HTTPException(413, "Копия слишком большая")
    hit(db, "backup", str(user.id), limit=30, seconds=3600)
    backup = Backup(user_id=user.id, iv=body.iv, ciphertext=body.ciphertext, size=size)
    db.add(backup)
    db.flush()
    keep = select(Backup.id).where(Backup.user_id == user.id).order_by(*NEWEST).limit(s.backups_kept)
    db.execute(delete(Backup).where(Backup.user_id == user.id, Backup.id.not_in(keep)))
    db.commit()
    return backup


@router.get("", response_model=list[BackupMeta])
def history(user: User = Depends(current_user), db: Session = Depends(get_db)) -> list[Backup]:
    return list(db.scalars(select(Backup).where(Backup.user_id == user.id).order_by(*NEWEST)))


@router.get("/latest", response_model=BackupOut)
def latest(user: User = Depends(current_user), db: Session = Depends(get_db)) -> Backup:
    backup = db.scalar(select(Backup).where(Backup.user_id == user.id).order_by(*NEWEST).limit(1))
    if backup is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Копий пока нет")
    return backup
