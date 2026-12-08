"""FocusAI API: optional accounts, encrypted backups, AI-reply feedback and team statistics."""

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from .config import get_settings
from .db import get_db
from .routers import admin, auth, backup, feedback, groups, pilot, push

app = FastAPI(
    title="FocusAI API",
    version="1.0.0",
    description="Аккаунт по желанию. Резервная копия шифруется на устройстве: сервер не может её прочитать.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().origins,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["authorization", "content-type", "x-admin-token", "x-cron-token", "x-member-token"],
)
for module in (auth, backup, feedback, pilot, push, groups, admin):
    app.include_router(module.router)


@app.middleware("http")
async def guard(request: Request, call_next):
    declared = request.headers.get("content-length", "0")
    if declared.isdigit() and int(declared) > get_settings().max_backup_bytes + 10_000:
        return JSONResponse({"detail": "Слишком большой запрос"}, status_code=413)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers.setdefault("Cache-Control", "no-store")
    return response


@app.get("/", include_in_schema=False)
def root() -> RedirectResponse:
    return RedirectResponse("/docs")


@app.get("/health", tags=["Служебное"])
def health(db: Session = Depends(get_db)) -> dict[str, bool]:
    db.execute(text("select 1"))
    return {"ok": True}
