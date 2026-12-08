"""Settings come from the environment; nothing secret has a default in production."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_SECRET = "dev-only-secret-change-me-in-production-0000"  # noqa: S105


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./focusai.db"
    jwt_secret: str = DEV_SECRET
    admin_token: str = ""  # empty → admin endpoints are closed
    allowed_origins: str = "https://focusai-v2.vercel.app,http://localhost:3000,http://localhost:4173"
    token_days: int = 30
    max_backup_bytes: int = 2_000_000
    backups_kept: int = 5
    vercel_env: str = ""
    vapid_public_key: str = ""  # empty → reminders are switched off
    vapid_private_key: str = ""
    vapid_contact: str = "https://focusai-v2.vercel.app"
    cron_token: str = ""  # lets the scheduler ask for due reminders to be sent

    @property
    def origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def sqlalchemy_url(self) -> str:
        """Hosted Postgres gives postgres:// URLs; SQLAlchemy needs the driver named."""
        url = self.database_url
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                return "postgresql+psycopg://" + url[len(prefix) :]
        return url


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    if s.vercel_env == "production" and (s.jwt_secret == DEV_SECRET or len(s.jwt_secret) < 32):
        raise RuntimeError("JWT_SECRET must be set to a long random value in production")
    return s
