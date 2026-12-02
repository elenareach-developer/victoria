from datetime import datetime

from pydantic import BaseModel, Field

from app.models import EntryType
from app.schemas.common import ORMModel


class JournalCreate(BaseModel):
    batch_id: int | None = None
    entry_type: EntryType
    title: str = Field(min_length=1, max_length=200)
    text: str = ""
    photo_url: str | None = None
    temperature_c: float | None = Field(
        default=None, description="Если не задано — берётся текущее показание датчика"
    )
    occurred_at: datetime | None = Field(default=None, description="По умолчанию — сейчас")


class BatchShort(ORMModel):
    id: int
    code: str


class JournalRead(ORMModel):
    id: int
    batch: BatchShort | None
    entry_type: EntryType
    title: str
    text: str
    photo_url: str | None
    temperature_c: float | None
    occurred_at: datetime
    created_at: datetime
