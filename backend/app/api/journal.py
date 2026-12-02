from datetime import datetime

from fastapi import APIRouter, Query, status
from sqlalchemy import func, select

from app.api.deps import DB, ClockDep
from app.core.errors import NotFoundError
from app.models import EntryType, Observation
from app.schemas.common import Page
from app.schemas.journal import JournalCreate, JournalRead
from app.services import sensors as sensor_svc
from app.services.batches import get_batch

router = APIRouter(prefix="/journal", tags=["journal"])


@router.get("", response_model=Page[JournalRead])
def list_entries(
    db: DB,
    batch_id: int | None = None,
    type: EntryType | None = None,  # noqa: A002
    from_: datetime | None = Query(None, alias="from"),
    to: datetime | None = None,
    limit: int = Query(20, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> Page[JournalRead]:
    cond = []
    if batch_id is not None:
        cond.append(Observation.batch_id == batch_id)
    if type is not None:
        cond.append(Observation.entry_type == type)
    if from_:
        cond.append(Observation.occurred_at >= from_)
    if to:
        cond.append(Observation.occurred_at <= to)
    total = db.scalar(select(func.count()).select_from(Observation).where(*cond)) or 0
    rows = db.scalars(
        select(Observation)
        .where(*cond)
        .order_by(Observation.occurred_at.desc(), Observation.id.desc())
        .limit(limit)
        .offset(offset)
    ).unique()
    return Page(
        items=[JournalRead.model_validate(r) for r in rows], total=total, limit=limit, offset=offset
    )


@router.get("/{entry_id}", response_model=JournalRead)
def get_entry(entry_id: int, db: DB) -> Observation:
    entry = db.get(Observation, entry_id)
    if entry is None:
        raise NotFoundError("JournalEntry", entry_id)
    return entry


@router.post("", response_model=JournalRead, status_code=status.HTTP_201_CREATED)
def create_entry(payload: JournalCreate, db: DB, clock: ClockDep) -> Observation:
    if payload.batch_id is not None:
        get_batch(db, payload.batch_id)

    temperature = payload.temperature_c
    if temperature is None and (sensor := sensor_svc.default_sensor(db)):
        sensor_svc.catch_up(db, sensor, clock.now())
        if reading := sensor_svc.latest_reading(db, sensor.id):
            temperature = reading.temperature_c

    entry = Observation(
        **payload.model_dump(exclude={"temperature_c", "occurred_at"}),
        temperature_c=temperature,
        occurred_at=payload.occurred_at or clock.now(),
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry
