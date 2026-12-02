from datetime import date, datetime
from typing import Self

from pydantic import BaseModel, Field, model_validator

from app.models import BatchStage
from app.schemas.common import ORMModel


class BatchCreate(BaseModel):
    plant_id: int
    sown_on: date
    trays: int = Field(default=1, ge=1, le=100)
    seed_amount_g: int | None = Field(
        default=None, ge=0, description="По умолчанию — норма высева × лотки"
    )
    tray_size_cm: str = Field(default="20×30", max_length=20)
    planned_harvest_on: date | None = Field(
        default=None, description="По умолчанию — посев + цикл культуры"
    )
    stage: BatchStage = BatchStage.SOWN
    notes: str = ""

    @model_validator(mode="after")
    def check_dates(self) -> Self:
        if self.planned_harvest_on and self.planned_harvest_on <= self.sown_on:
            raise ValueError("Дата сбора должна быть позже даты посева")
        return self


class PlantShort(ORMModel):
    id: int
    name: str
    variety: str


class BatchRead(ORMModel):
    id: int
    code: str
    plant: PlantShort
    sown_on: date
    stage: BatchStage
    trays: int
    tray_size_cm: str
    seed_amount_g: int
    planned_harvest_on: date
    notes: str
    created_at: datetime
    updated_at: datetime
    # Вычисляемые поля — считает backend, не интерфейс.
    age_days: int
    days_to_harvest: int
    progress: float
    expected_yield_g: int
    is_active: bool
    harvest_due: bool
