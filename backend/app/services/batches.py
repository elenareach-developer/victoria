"""Посадки: создание, коды, возраст, прогноз (TECH_PLAN §3.1)."""

import re
from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.models import Batch, BatchStage, Plant
from app.models.enums import INACTIVE_STAGES


@dataclass(frozen=True)
class BatchMetrics:
    age_days: int
    days_to_harvest: int
    progress: float
    expected_yield_g: int
    is_active: bool
    harvest_due: bool


def compute_metrics(batch: Batch, today: date) -> BatchMetrics:
    age = (today - batch.sown_on).days
    growing_days = max((batch.planned_harvest_on - batch.sown_on).days, 1)
    is_active = batch.stage not in INACTIVE_STAGES
    return BatchMetrics(
        age_days=max(age, 0),
        days_to_harvest=(batch.planned_harvest_on - today).days,
        progress=round(min(max(age / growing_days, 0.0), 1.0), 3),
        # После сбора (Спринт 4) прогноз заменится фактическим урожаем.
        expected_yield_g=batch.plant.expected_yield_per_tray_g * batch.trays,
        is_active=is_active,
        harvest_due=is_active and today >= batch.planned_harvest_on,
    )


def get_batch(db: Session, batch_id: int) -> Batch:
    batch = db.get(Batch, batch_id)
    if batch is None:
        raise NotFoundError("Batch", batch_id)
    return batch


def next_code(db: Session, prefix: str) -> str:
    codes = db.scalars(select(Batch.code).where(Batch.code.like(f"{prefix}-%"))).all()
    numbers = [int(m.group(1)) for c in codes if (m := re.fullmatch(rf"{prefix}-(\d+)", c))]
    return f"{prefix}-{max(numbers, default=0) + 1:03d}"


def create_batch(
    db: Session,
    *,
    plant: Plant,
    sown_on: date,
    trays: int = 1,
    seed_amount_g: int | None = None,
    tray_size_cm: str = "20×30",
    planned_harvest_on: date | None = None,
    stage: BatchStage = BatchStage.SOWN,
    notes: str = "",
    code: str | None = None,
) -> Batch:
    batch = Batch(
        code=code or next_code(db, plant.code_prefix),
        plant=plant,
        sown_on=sown_on,
        stage=stage,
        trays=trays,
        tray_size_cm=tray_size_cm,
        seed_amount_g=seed_amount_g if seed_amount_g is not None else plant.seed_per_tray_g * trays,
        planned_harvest_on=planned_harvest_on or sown_on + timedelta(days=plant.growing_days),
        notes=notes,
    )
    db.add(batch)
    db.flush()
    return batch


def active_plants(db: Session) -> list[Plant]:
    """Культуры, у которых есть активные посадки (по ним считается общий климат-статус)."""
    return list(
        db.scalars(
            select(Plant)
            .join(Batch)
            .where(Batch.stage.not_in(list(INACTIVE_STAGES)))
            .distinct()
            .order_by(Plant.id)
        )
    )
