from dataclasses import asdict

from fastapi import APIRouter, Query, status
from sqlalchemy import select

from app.api.deps import DB, ClockDep
from app.core.errors import NotFoundError
from app.models import Batch, BatchStage, Plant
from app.schemas.batch import (
    BatchCreate,
    BatchRead,
    BatchUpdate,
    StageChangeRequest,
    TimelineItem,
)
from app.services import batches as svc

router = APIRouter(prefix="/batches", tags=["batches"])

BATCH_FIELDS = (
    "id",
    "code",
    "plant",
    "sown_on",
    "stage",
    "trays",
    "tray_size_cm",
    "seed_amount_g",
    "planned_harvest_on",
    "notes",
    "created_at",
    "updated_at",
)


def to_read(batch: Batch, clock: ClockDep) -> BatchRead:
    """Собирает ответ: поля посадки + вычисляемые метрики из сервиса."""
    metrics = svc.compute_metrics(batch, clock.today())
    fields = {name: getattr(batch, name) for name in BATCH_FIELDS}
    return BatchRead(**fields, **asdict(metrics))


@router.get("", response_model=list[BatchRead])
def list_batches(
    db: DB,
    clock: ClockDep,
    stage: BatchStage | None = None,
    plant_id: int | None = None,
    active: bool | None = Query(None, description="true — только активные посадки"),
) -> list[BatchRead]:
    query = select(Batch).order_by(Batch.sown_on.desc(), Batch.id.desc())
    if stage:
        query = query.where(Batch.stage == stage)
    if plant_id:
        query = query.where(Batch.plant_id == plant_id)
    result = [to_read(b, clock) for b in db.scalars(query).unique()]
    if active is not None:
        result = [b for b in result if b.is_active == active]
    return result


@router.get("/{batch_id}", response_model=BatchRead)
def get_batch(batch_id: int, db: DB, clock: ClockDep) -> BatchRead:
    return to_read(svc.get_batch(db, batch_id), clock)


@router.post("", response_model=BatchRead, status_code=status.HTTP_201_CREATED)
def create_batch(payload: BatchCreate, db: DB, clock: ClockDep) -> BatchRead:
    plant = db.get(Plant, payload.plant_id)
    if plant is None:
        raise NotFoundError("Plant", payload.plant_id)
    batch = svc.create_batch(
        db, plant=plant, created_at=clock.now(), **payload.model_dump(exclude={"plant_id"})
    )
    db.commit()
    return to_read(batch, clock)


@router.put("/{batch_id}", response_model=BatchRead)
def update_batch(batch_id: int, payload: BatchUpdate, db: DB, clock: ClockDep) -> BatchRead:
    batch = svc.get_batch(db, batch_id)
    svc.update_batch(db, batch, payload.model_dump(exclude_unset=True), at=clock.now())
    db.commit()
    return to_read(batch, clock)


@router.patch("/{batch_id}/status", response_model=BatchRead)
def change_status(batch_id: int, payload: StageChangeRequest, db: DB, clock: ClockDep) -> BatchRead:
    batch = svc.get_batch(db, batch_id)
    svc.change_stage(db, batch, payload.stage, at=clock.now(), note=payload.note)
    db.commit()
    return to_read(batch, clock)


@router.get("/{batch_id}/timeline", response_model=list[TimelineItem])
def batch_timeline(batch_id: int, db: DB) -> list[TimelineItem]:
    batch = svc.get_batch(db, batch_id)
    return [TimelineItem(**asdict(e)) for e in svc.timeline(db, batch)]
