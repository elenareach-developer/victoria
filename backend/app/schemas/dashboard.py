from datetime import date, datetime

from pydantic import BaseModel

from app.models import BatchStage
from app.schemas.climate import ClimateStatusRead, ReadingRead
from app.schemas.journal import JournalRead
from app.services.climate import ClimateStatus


class DashboardCards(BaseModel):
    plants_count: int
    active_batches: int
    temperature_c: float | None
    climate_status: ClimateStatus | None
    expected_yield_g: int
    # Выручка появится вместе с бизнес-модулем (Спринт 4).
    revenue_cents: int | None


class AttentionItemRead(BaseModel):
    kind: str
    severity: ClimateStatus
    title: str
    message: str
    plant_id: int | None
    batch_id: int | None


class UpcomingHarvest(BaseModel):
    batch_id: int
    code: str
    plant_name: str
    stage: BatchStage
    planned_harvest_on: date
    days_to_harvest: int
    expected_yield_g: int
    progress: float


class DashboardRead(BaseModel):
    greenhouse_name: str
    owner_name: str
    now: datetime
    today: date
    cards: DashboardCards
    climate: ClimateStatusRead | None
    temperature_24h: list[ReadingRead]
    attention: list[AttentionItemRead]
    upcoming_harvests: list[UpcomingHarvest]
    recent_journal: list[JournalRead]
