"""Посадки: создание, коды, возраст, прогноз, стадии, история (TECH_PLAN §3.1)."""

import re
from dataclasses import dataclass
from datetime import date, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError, ConflictError, NotFoundError
from app.models import Batch, BatchStage, BatchStageChange, Observation, Plant
from app.models.enums import INACTIVE_STAGES

# Стадии выращивания по порядку. «Собрано» и «Завершено» — вне этой цепочки.
GROWTH_ORDER: tuple[BatchStage, ...] = (
    BatchStage.PREPARING,
    BatchStage.SOWN,
    BatchStage.GERMINATING,
    BatchStage.GROWING,
    BatchStage.READY,
)


@dataclass(frozen=True)
class BatchMetrics:
    age_days: int
    days_to_harvest: int
    progress: float
    expected_yield_g: int
    is_active: bool
    harvest_due: bool
    allowed_stages: list[BatchStage]


def allowed_transitions(stage: BatchStage) -> list[BatchStage]:
    """Куда можно перевести посадку через смену стадии (TECH_PLAN §2.2):

    - вперёд по цепочке выращивания на любую стадию;
    - назад только на одну стадию — исправить ошибку;
    - «Завершено» — из любой активной стадии (например, посадка погибла) и после сбора;
    - «Собрано» — только через запись урожая (Спринт 4), не через смену стадии.
    """
    if stage == BatchStage.COMPLETED:
        return []
    if stage == BatchStage.HARVESTED:
        return [BatchStage.COMPLETED]
    i = GROWTH_ORDER.index(stage)
    back = [GROWTH_ORDER[i - 1]] if i > 0 else []
    return [*back, *GROWTH_ORDER[i + 1 :], BatchStage.COMPLETED]


def compute_metrics(batch: Batch, today: date) -> BatchMetrics:
    age = (today - batch.sown_on).days
    growing_days = max((batch.planned_harvest_on - batch.sown_on).days, 1)
    is_active = batch.stage not in INACTIVE_STAGES
    return BatchMetrics(
        age_days=max(age, 0),
        days_to_harvest=(batch.planned_harvest_on - today).days,
        progress=1.0 if not is_active else round(min(max(age / growing_days, 0.0), 1.0), 3),
        # После сбора (Спринт 4) прогноз заменится фактическим урожаем.
        expected_yield_g=batch.plant.expected_yield_per_tray_g * batch.trays,
        is_active=is_active,
        harvest_due=is_active and today >= batch.planned_harvest_on,
        allowed_stages=allowed_transitions(batch.stage),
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
    created_at: datetime,
    trays: int = 1,
    seed_amount_g: int | None = None,
    tray_size_cm: str = "20×30",
    planned_harvest_on: date | None = None,
    stage: BatchStage = BatchStage.SOWN,
    notes: str = "",
    code: str | None = None,
) -> Batch:
    if stage in INACTIVE_STAGES:
        raise AppError(
            "Новая посадка не может быть сразу собранной или завершённой",
            code="INVALID_INITIAL_STAGE",
            status_code=422,
        )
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
        created_at=created_at,
        updated_at=created_at,
    )
    db.add(batch)
    db.flush()
    db.add(
        BatchStageChange(batch_id=batch.id, from_stage=None, to_stage=stage, changed_at=created_at)
    )
    return batch


def change_stage(
    db: Session, batch: Batch, to: BatchStage, *, at: datetime, note: str = "", force: bool = False
) -> BatchStageChange:
    """Меняет стадию с проверкой правил. force=True — для служебных сценариев (сбор, seed)."""
    if not force:
        if to == BatchStage.HARVESTED:
            raise ConflictError(
                "Стадию «Собрано» ставит запись урожая, а не ручная смена стадии",
                code="HARVEST_REQUIRED",
            )
        allowed = allowed_transitions(batch.stage)
        if to not in allowed:
            raise ConflictError(
                f"Нельзя перевести посадку {batch.code} из «{batch.stage}» в «{to}»",
                code="INVALID_STAGE_TRANSITION",
                details={"from": batch.stage, "to": to, "allowed": allowed},
            )
    change = BatchStageChange(
        batch_id=batch.id, from_stage=batch.stage, to_stage=to, note=note, changed_at=at
    )
    batch.stage = to
    batch.updated_at = at
    db.add(change)
    return change


def update_batch(db: Session, batch: Batch, changes: dict, *, at: datetime) -> Batch:
    """Частичное редактирование.

    Если сдвинули дату посева, а план сбора не передан, план сдвигается на столько же.
    Если изменили число лотков, а количество семян не передано, семена пересчитываются
    пропорционально.
    """
    if "sown_on" in changes and "planned_harvest_on" not in changes:
        shift = changes["sown_on"] - batch.sown_on
        changes["planned_harvest_on"] = batch.planned_harvest_on + shift
    if "trays" in changes and "seed_amount_g" not in changes:
        changes["seed_amount_g"] = round(batch.seed_amount_g * changes["trays"] / batch.trays)
    sown = changes.get("sown_on", batch.sown_on)
    planned = changes.get("planned_harvest_on", batch.planned_harvest_on)
    if planned <= sown:
        raise AppError(
            "Дата сбора должна быть позже даты посева",
            code="VALIDATION_ERROR",
            status_code=422,
            details={"errors": [{"field": "planned_harvest_on", "message": "раньше посева"}]},
        )
    for key, value in changes.items():
        setattr(batch, key, value)
    batch.updated_at = at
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


@dataclass(frozen=True)
class TimelineEvent:
    kind: str  # created | stage_change | journal
    at: datetime
    title: str
    text: str = ""
    from_stage: BatchStage | None = None
    to_stage: BatchStage | None = None
    journal_id: int | None = None
    entry_type: str | None = None
    temperature_c: float | None = None
    seq: int = 0  # порядок записи — разрешает равное время


def timeline(db: Session, batch: Batch) -> list[TimelineEvent]:
    """История посадки: создание, смены стадий и записи дневника — от новых к старым."""
    events: list[TimelineEvent] = []
    for ch in db.scalars(select(BatchStageChange).where(BatchStageChange.batch_id == batch.id)):
        events.append(
            TimelineEvent(
                kind="created" if ch.from_stage is None else "stage_change",
                at=ch.changed_at,
                title="Посадка создана" if ch.from_stage is None else "Смена стадии",
                text=ch.note,
                from_stage=ch.from_stage,
                to_stage=ch.to_stage,
                seq=ch.id,
            )
        )
    for ob in db.scalars(select(Observation).where(Observation.batch_id == batch.id)).unique():
        events.append(
            TimelineEvent(
                kind="journal",
                at=ob.occurred_at,
                title=ob.title,
                text=ob.text,
                journal_id=ob.id,
                entry_type=ob.entry_type,
                temperature_c=ob.temperature_c,
                seq=ob.id,
            )
        )
    # При равном времени: создание раньше смены стадии, смена раньше записи.
    order = {"created": 0, "stage_change": 1, "journal": 2}
    return sorted(events, key=lambda e: (e.at, order[e.kind], e.seq), reverse=True)
