"""Снимок состояния оранжереи: климат «сейчас» и данные главного экрана."""

from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.models import Batch, Observation, Plant, Sensor, SensorReading
from app.services import sensors as sensor_svc
from app.services.batches import BatchMetrics, active_plants, compute_metrics
from app.services.climate import ClimateStatus, GreenhouseClimate, greenhouse_climate


@dataclass(frozen=True)
class ClimateSnapshot:
    sensor: Sensor
    reading: SensorReading
    climate: GreenhouseClimate


def plants_for_status(db: Session) -> list[Plant]:
    # Нет активных посадок — оцениваем по всему каталогу, чтобы статус оставался осмысленным.
    return active_plants(db) or list(db.scalars(select(Plant).order_by(Plant.id)))


def resolve_sensor(db: Session, sensor_id: str | None = None) -> Sensor:
    if sensor_id:
        return sensor_svc.get_sensor(db, sensor_id)
    sensor = sensor_svc.default_sensor(db)
    if sensor is None:
        raise AppError("В оранжерее нет активного датчика", code="NO_SENSOR", status_code=404)
    return sensor


def climate_snapshot(db: Session, now: datetime, sensor_id: str | None = None) -> ClimateSnapshot:
    sensor = resolve_sensor(db, sensor_id)
    sensor_svc.catch_up(db, sensor, now)
    reading = sensor_svc.latest_reading(db, sensor.id)
    if reading is None:
        raise AppError("У датчика ещё нет показаний", code="NO_READINGS", status_code=404)
    return ClimateSnapshot(
        sensor, reading, greenhouse_climate(reading.temperature_c, plants_for_status(db))
    )


# ---------- Dashboard ----------


@dataclass(frozen=True)
class BatchWithMetrics:
    batch: Batch
    metrics: BatchMetrics


@dataclass(frozen=True)
class AttentionItem:
    kind: str  # climate | harvest_due
    severity: ClimateStatus
    title: str
    message: str
    plant_id: int | None = None
    batch_id: int | None = None


@dataclass(frozen=True)
class DashboardData:
    plants_count: int
    batches: list[BatchWithMetrics]
    climate: ClimateSnapshot | None
    temperature_24h: list[SensorReading]
    attention: list[AttentionItem]
    upcoming: list[BatchWithMetrics]
    recent_journal: list[Observation]

    @property
    def active(self) -> list[BatchWithMetrics]:
        return [b for b in self.batches if b.metrics.is_active]


def _fmt_c(t: float) -> str:
    return f"{t:.1f}".replace(".", ",") + " °C"


def _climate_attention(
    snapshot: ClimateSnapshot, active: list[BatchWithMetrics]
) -> list[AttentionItem]:
    items = []
    t = snapshot.reading.temperature_c
    for pc in snapshot.climate.by_plant:
        if pc.status == ClimateStatus.NORMAL:
            continue
        codes = [b.batch.code for b in active if b.batch.plant_id == pc.plant.id]
        if not codes:
            continue
        th = pc.thresholds
        lo, hi = th.min_c + th.warn_margin_c, th.max_c - th.warn_margin_c
        direction = "холоднее" if t < lo else "теплее"
        items.append(
            AttentionItem(
                kind="climate",
                severity=pc.status,
                title=f"{pc.plant.name}: {_fmt_c(t)}",
                message=(
                    f"В оранжерее {direction}, чем любит {pc.plant.name.lower()} "
                    f"(комфортно {lo:g}–{hi:g} °C). Посадки: {', '.join(codes)}."
                ),
                plant_id=pc.plant.id,
            )
        )
    return items


def _harvest_attention(active: list[BatchWithMetrics]) -> list[AttentionItem]:
    items = []
    for b in active:
        if not b.metrics.harvest_due:
            continue
        overdue = -b.metrics.days_to_harvest
        message = (
            "Срок сбора наступил сегодня." if overdue == 0 else f"Сбор просрочен на {overdue} дн."
        )
        items.append(
            AttentionItem(
                kind="harvest_due",
                # Просрочка больше 2 дней — микрозелень перерастает.
                severity=ClimateStatus.CRITICAL if overdue > 2 else ClimateStatus.WARNING,
                title=f"{b.batch.code} · {b.batch.plant.name}: пора собирать",
                message=message,
                plant_id=b.batch.plant_id,
                batch_id=b.batch.id,
            )
        )
    return items


def dashboard(db: Session, now: datetime, today) -> DashboardData:  # noqa: ANN001
    batches = [
        BatchWithMetrics(b, compute_metrics(b, today))
        for b in db.scalars(select(Batch).order_by(Batch.planned_harvest_on, Batch.id)).unique()
    ]
    active = [b for b in batches if b.metrics.is_active]

    snapshot: ClimateSnapshot | None
    try:
        snapshot = climate_snapshot(db, now)
    except AppError:
        snapshot = None

    readings: list[SensorReading] = []
    if snapshot:
        readings = list(
            db.scalars(
                select(SensorReading)
                .where(
                    SensorReading.sensor_id == snapshot.sensor.id,
                    SensorReading.timestamp > now - timedelta(hours=24),
                )
                .order_by(SensorReading.timestamp)
            )
        )

    attention = (_climate_attention(snapshot, active) if snapshot else []) + _harvest_attention(
        active
    )
    attention.sort(key=lambda a: a.severity != ClimateStatus.CRITICAL)

    return DashboardData(
        plants_count=db.scalar(select(func.count()).select_from(Plant)) or 0,
        batches=batches,
        climate=snapshot,
        temperature_24h=readings,
        attention=attention,
        upcoming=active[:5],
        recent_journal=list(
            db.scalars(
                select(Observation)
                .order_by(Observation.occurred_at.desc(), Observation.id.desc())
                .limit(5)
            ).unique()
        ),
    )
