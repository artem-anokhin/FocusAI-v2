from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Feedback
from ..ratelimit import client_ip, hit
from ..schemas import FeedbackIn

router = APIRouter(tags=["Оценки ответов ИИ"])


@router.post("/feedback", status_code=status.HTTP_204_NO_CONTENT)
def add_feedback(body: FeedbackIn, request: Request, db: Session = Depends(get_db)) -> None:
    """Anonymous: only the rating, the reason and the knowledge card id are stored."""
    hit(db, "feedback", client_ip(request), limit=120, seconds=3600)
    db.add(Feedback(rating=body.rating, reason=body.reason, card_id=body.card_id))
    db.commit()
