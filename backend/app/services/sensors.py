"""Показания датчиков.

Виртуальный датчик «догоняет» время при чтении: если с последнего измерения прошло
больше интервала, недостающие точки генерируются. Так данные всегда свежие без
фонового процесса. Фоновая генерация и сценарии — Спринт 3.
"""

from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import NotFoundError
from app.models import Sensor, SensorReading, SensorSourceType
from app.simulator.dummy import DummyTemperatureSource


def get_sensor(db: Session, sensor_id: str) -> Sensor:
    sensor = db.get(Sensor, sensor_id)
    if sensor is None:
        raise NotFoundError("Sensor", sensor_id)
    return sensor


def default_sensor(db: Session) -> Sensor | None:
    return db.scalars(
        select(Sensor)
        .where(Sensor.is_active.is_(True), Sensor.type == "temperature")
        .order_by(Sensor.id)
    ).first()


def latest_reading(db: Session, sensor_id: str) -> SensorReading | None:
    return db.scalars(
        select(SensorReading)
        .where(SensorReading.sensor_id == sensor_id)
        .order_by(SensorReading.timestamp.desc())
        .limit(1)
    ).first()


def floor_to_interval(at: datetime, minutes: int) -> datetime:
    at = at.replace(second=0, microsecond=0)
    return at - timedelta(minutes=at.minute % minutes)


def catch_up(db: Session, sensor: Sensor, now: datetime) -> int:
    """Догенерирует показания виртуального датчика до `now`. Возвращает число новых точек."""
    if sensor.source != SensorSourceType.DUMMY or not sensor.is_active:
        return 0

    interval = timedelta(minutes=sensor.interval_minutes)
    last = latest_reading(db, sensor.id)
    window_start = floor_to_interval(now, sensor.interval_minutes) - timedelta(
        hours=get_settings().sensor_catch_up_hours
    )

    if last is None or last.timestamp < window_start:
        source = DummyTemperatureSource(scenario=sensor.scenario)
        start = window_start
    else:
        source = DummyTemperatureSource(
            scenario=sensor.scenario, previous_c=last.temperature_c, previous_at=last.timestamp
        )
        start = last.timestamp + interval

    if start > now:
        return 0
    count = int((now - start) / interval) + 1
    db.add_all(
        SensorReading(sensor_id=sensor.id, timestamp=at, temperature_c=t)
        for at, t in source.series(start, count, interval)
    )
    db.commit()
    return count
