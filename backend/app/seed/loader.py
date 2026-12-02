import random
from datetime import datetime, time, timedelta

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.clock import Clock
from app.models import Batch, Observation, Plant, Sensor, SensorReading
from app.seed import data
from app.services.batches import create_batch
from app.services.sensors import floor_to_interval
from app.simulator.dummy import DummyTemperatureSource

# Порядок важен: сначала зависимые таблицы.
TABLES = (Observation, SensorReading, Sensor, Batch, Plant)


def reset(db: Session) -> None:
    for model in TABLES:
        db.execute(delete(model))
    db.commit()


def is_seeded(db: Session) -> bool:
    return db.scalar(select(Plant.id).limit(1)) is not None


def seed(db: Session, clock: Clock) -> None:
    today = clock.today()

    plants = {p["code_prefix"]: Plant(**p) for p in data.PLANTS}
    db.add_all(plants.values())
    db.flush()

    batches: dict[str, Batch] = {}
    for code, prefix, days_ago, stage in data.BATCHES:
        batches[code] = create_batch(
            db,
            plant=plants[prefix],
            code=code,
            sown_on=today - timedelta(days=days_ago),
            stage=stage,
        )

    sensor = Sensor(**data.SENSOR)
    db.add(sensor)
    interval = timedelta(minutes=sensor.interval_minutes)
    end = floor_to_interval(clock.now(), sensor.interval_minutes)
    start = end - interval * (data.READINGS_COUNT - 1)
    source = DummyTemperatureSource(rng=random.Random(data.READINGS_SEED))
    readings = [
        SensorReading(sensor_id=sensor.id, timestamp=at, temperature_c=t)
        for at, t in source.series(start, data.READINGS_COUNT, interval)
    ]
    db.add_all(readings)

    for code, entry_type, days_ago, hour, title, text in data.JOURNAL:
        occurred = datetime.combine(today - timedelta(days=days_ago), time(hour), clock.tz)
        occurred = min(occurred, clock.now())
        db.add(
            Observation(
                batch=batches[code] if code else None,
                entry_type=entry_type,
                title=title,
                text=text,
                occurred_at=occurred,
                temperature_c=_reading_near(readings, occurred),
            )
        )
    db.commit()


def _reading_near(readings: list[SensorReading], at: datetime) -> float | None:
    """Температура на момент записи — если запись попадает в окно показаний."""
    if not readings or at < readings[0].timestamp:
        return None
    return min(readings, key=lambda r: abs(r.timestamp - at)).temperature_c
