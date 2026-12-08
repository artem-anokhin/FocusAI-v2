from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

AuthKey = Field(
    pattern=r"^[0-9a-f]{64}$", description="PBKDF2 output derived on the device; never the password"
)


class Register(BaseModel):
    email: EmailStr
    auth_key: str = AuthKey
    accept_privacy: Literal[True] = Field(description="The person agreed to keep a copy on the server")


class Login(BaseModel):
    email: EmailStr
    auth_key: str = AuthKey


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"  # noqa: S105


class Me(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    email: str
    created_at: datetime


class BackupIn(BaseModel):
    iv: str = Field(pattern=r"^[A-Za-z0-9+/=]{16,32}$")
    ciphertext: str = Field(min_length=24, pattern=r"^[A-Za-z0-9+/=]+$")


class BackupMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    size: int
    created_at: datetime


class BackupOut(BackupMeta):
    iv: str
    ciphertext: str


class FeedbackIn(BaseModel):
    rating: Literal["up", "down"]
    reason: Literal["Не по делу", "Банально", "Слишком длинно", "Не так понял"] | None = None
    card_id: str | None = Field(default=None, pattern=r"^[a-z0-9-]{1,40}$")


class Count(BaseModel):
    name: str
    count: int


class Stats(BaseModel):
    users: int
    users_with_backup: int
    feedback_total: int
    helpful_share: float | None
    miss_reasons: list[Count]
    missed_cards: list[Count]
    feedback_by_day: list[Count]
