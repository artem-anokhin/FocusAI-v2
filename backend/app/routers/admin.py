import secrets
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from fastapi.responses import HTMLResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import get_db
from ..models import Backup, Feedback, PilotDay, PilotMember, PilotScore, User
from ..ratelimit import client_ip, hit
from ..schemas import Count, Pilot, Retention, Stats

router = APIRouter(prefix="/admin", tags=["Статистика для команды"])


def admin(request: Request, x_admin_token: str = Header(default=""), db: Session = Depends(get_db)) -> None:
    hit(db, "admin", client_ip(request), limit=60, seconds=900)
    expected = get_settings().admin_token
    if not expected or not secrets.compare_digest(x_admin_token.encode(), expected.encode()):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Нет доступа")


def counts(db: Session, column, *where) -> list[Count]:
    query = select(column, func.count()).where(column.is_not(None), *where).group_by(column)
    return [Count(name=str(n), count=c) for n, c in db.execute(query.order_by(func.count().desc()).limit(10))]


def pilot_stats(db: Session) -> Pilot:
    today = datetime.now(UTC).date()
    members = db.scalars(select(PilotMember)).all()
    last: dict[int, int] = dict(
        db.execute(select(PilotDay.member_id, func.max(PilotDay.day)).group_by(PilotDay.member_id)).all()
    )
    retention = []
    for day in (3, 7, 14):
        eligible = [m for m in members if (today - m.joined).days >= day]
        returned = sum(1 for m in eligible if last.get(m.id, 0) >= day)
        retention.append(Retention(day=day, eligible=len(eligible), returned=returned))
    scores: dict[int, dict[str, int]] = {}
    for row in db.scalars(select(PilotScore)):
        scores.setdefault(row.member_id, {})[row.phase] = row.score
    # Only people who answered both times: otherwise the two averages describe different groups.
    pairs = [(s["start"], s["end"]) for s in scores.values() if {"start", "end"} <= s.keys()]
    mean = (lambda i: round(sum(p[i] for p in pairs) / len(pairs), 1)) if pairs else (lambda i: None)
    return Pilot(
        members=len(members), retention=retention, paired=len(pairs), who5_start=mean(0), who5_end=mean(1)
    )


@router.get("/stats", response_model=Stats, dependencies=[Depends(admin)])
def stats(db: Session = Depends(get_db)) -> Stats:
    total = db.scalar(select(func.count(Feedback.id))) or 0
    up = db.scalar(select(func.count(Feedback.id)).where(Feedback.rating == "up")) or 0
    day = func.date(Feedback.created_at)
    since = datetime.now(UTC) - timedelta(days=14)
    by_day = db.execute(
        select(day, func.count()).where(Feedback.created_at >= since).group_by(day).order_by(day)
    )
    return Stats(
        users=db.scalar(select(func.count(User.id))) or 0,
        users_with_backup=db.scalar(select(func.count(func.distinct(Backup.user_id)))) or 0,
        feedback_total=total,
        helpful_share=round(up / total, 3) if total else None,
        miss_reasons=counts(db, Feedback.reason),
        missed_cards=counts(db, Feedback.card_id, Feedback.rating == "down"),
        feedback_by_day=[Count(name=str(d), count=c) for d, c in by_day],
        pilot=pilot_stats(db),
    )


PAGE = """<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>FocusAI · статистика</title>
<style>body{font:16px system-ui;max-width:560px;margin:32px auto;padding:0 16px}input,button{font:inherit;padding:8px}
td{padding:4px 16px 4px 0}h2{font-size:17px;margin-top:28px}</style>
<h1>FocusAI · статистика</h1>
<form id="f"><input id="t" type="password" placeholder="Токен администратора" required> <button>Показать</button></form>
<div id="out"></div>
<script>
const out = document.getElementById("out");
const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
function table(title, rows) {
  out.append(el("h2", title));
  const t = document.createElement("table");
  for (const [a, b] of rows) { const tr = document.createElement("tr"); tr.append(el("td", a), el("td", b)); t.append(tr); }
  out.append(rows.length ? t : el("p", "пока пусто"));
}
document.getElementById("f").onsubmit = async (ev) => {
  ev.preventDefault();
  const r = await fetch("/admin/stats", { headers: { "x-admin-token": document.getElementById("t").value } });
  out.textContent = "";
  if (!r.ok) return out.append(el("p", "Нет доступа"));
  const s = await r.json(), list = (x) => x.map((i) => [i.name, i.count]);
  table("Всего", [["Аккаунтов", s.users], ["С копией", s.users_with_backup], ["Оценок", s.feedback_total],
    ["Доля «полезно»", s.helpful_share == null ? "—" : Math.round(s.helpful_share * 100) + "%"]]);
  table("Почему «мимо»", list(s.miss_reasons));
  table("Карточки в неудачных ответах", list(s.missed_cards));
  table("Оценки по дням", list(s.feedback_by_day));
  const q = s.pilot;
  table("Пилот", [["Участников", q.members], ...q.retention.map((r) => ["Вернулись на день " + r.day + " или позже", r.returned + " из " + r.eligible]),
    ["Ответили дважды", q.paired], ["WHO-5 в начале", q.who5_start ?? "—"], ["WHO-5 через 2 недели", q.who5_end ?? "—"]]);
};
</script>"""


@router.get("", response_class=HTMLResponse, include_in_schema=False)
def page() -> str:
    return PAGE
