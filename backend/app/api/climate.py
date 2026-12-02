from datetime import datetime

from fastapi import APIRouter, Query
from sqlalchemy import func, select

from app.api.deps import DB, ClockDep
from app.core.errors import AppError
from app.models import Plant, Sensor, SensorReading
from app.schemas.climate import (
    ClimateHistory,
    ClimateStatusRead,
    CurrentClimate,
    PlantClimateRead,
    ReadingRead,
    SensorRead,
    ThresholdsRead,
)
from app.services import sensors as sensor_svc
from app.services.batches import active_plants
from app.services.climate import Thresholds, greenhouse_climate

router = APIRouter(tags=["climate"])


def _sensor(db: DB, sensor_id: str | None) -> Sensor:
    if sensor_id:
        return sensor_svc.get_sensor(db, sensor_id)
    sensor = sensor_svc.default_sensor(db)
    if sensor is None:
        raise AppError("В оранжерее нет активного датчика", code="NO_SENSOR", status_code=404)
    return sensor


def _fresh_reading(db: DB, clock: ClockDep, sensor: Sensor) -> SensorReading:
    sensor_svc.catch_up(db, sensor, clock.now())
    reading = sensor_svc.latest_reading(db, sensor.id)
    if reading is None:
        raise AppError("У датчика ещё нет показаний", code="NO_READINGS", status_code=404)
    return reading


def _plants_for_status(db: DB) -> list[Plant]:
    # Нет активных посадок — оцениваем по всему каталогу, чтобы статус оставался осмысленным.
    return active_plants(db) or list(db.scalars(select(Plant).order_by(Plant.id)))


@router.get("/climate/current", response_model=CurrentClimate)
def current(db: DB, clock: ClockDep, sensor_id: str | None = None) -> CurrentClimate:
    sensor = _sensor(db, sensor_id)
    reading = _fresh_reading(db, clock, sensor)
    gh = greenhouse_climate(reading.temperature_c, _plants_for_status(db))
    return CurrentClimate(
        sensor_id=sensor.id,
        timestamp=reading.timestamp,
        temperature_c=reading.temperature_c,
        status=gh.overall,
    )


@router.get("/climate/status", response_model=ClimateStatusRead)
def climate_status(db: DB, clock: ClockDep, sensor_id: str | None = None) -> ClimateStatusRead:
    sensor = _sensor(db, sensor_id)
    reading = _fresh_reading(db, clock, sensor)
    gh = greenhouse_climate(reading.temperature_c, _plants_for_status(db))
    return ClimateStatusRead(
        sensor_id=sensor.id,
        timestamp=reading.timestamp,
        temperature_c=reading.temperature_c,
        overall=gh.overall,
        deciding_plant_id=gh.deciding_plant.id if gh.deciding_plant else None,
        by_plant=[
            PlantClimateRead(
                plant_id=pc.plant.id,
                plant_name=pc.plant.name,
                status=pc.status,
                thresholds=ThresholdsRead(**pc.thresholds.__dict__),
            )
            for pc in gh.by_plant
        ],
    )


@router.get("/climate/thresholds", response_model=list[PlantClimateRead])
def thresholds(db: DB) -> list[PlantClimateRead]:
    return [
        PlantClimateRead(
            plant_id=p.id,
            plant_name=p.name,
            status="normal",
            thresholds=ThresholdsRead(**Thresholds.from_plant(p).__dict__),
        )
        for p in db.scalars(select(Plant).order_by(Plant.id))
    ]


@router.get("/climate/history", response_model=ClimateHistory)
def history(
    db: DB,
    clock: ClockDep,
    sensor_id: str | None = None,
    from_: datetime | None = Query(None, alias="from"),
    to: datetime | None = None,
    limit: int = Query(48, ge=1, le=1000),
    offset: int = Query(0, ge=0),
) -> ClimateHistory:
    sensor = _sensor(db, sensor_id)
    sensor_svc.catch_up(db, sensor, clock.now())
    cond = [SensorReading.sensor_id == sensor.id]
    if from_:
        cond.append(SensorReading.timestamp >= from_)
    if to:
        cond.append(SensorReading.timestamp <= to)
    total, mn, mx, avg = db.execute(
        select(
            func.count(),
            func.min(SensorReading.temperature_c),
            func.max(SensorReading.temperature_c),
            func.avg(SensorReading.temperature_c),
        ).where(*cond)
    ).one()
    # Новейшие точки — первыми страницами, но внутри страницы по возрастанию (для графика).
    rows = db.scalars(
        select(SensorReading)
        .where(*cond)
        .order_by(SensorReading.timestamp.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    return ClimateHistory(
        sensor_id=sensor.id,
        items=[ReadingRead.model_validate(r) for r in reversed(rows)],
        total=total,
        limit=limit,
        offset=offset,
        min_c=mn,
        max_c=mx,
        avg_c=round(avg, 2) if avg is not None else None,
    )


@router.get("/sensors", response_model=list[SensorRead], tags=["sensors"])
def list_sensors(db: DB) -> list[Sensor]:
    return list(db.scalars(select(Sensor).order_by(Sensor.id)))
