"""Климат-статус оранжереи (TECH_PLAN §3.2).

Для культуры с нормой [min, max], отступом m и критическими границами [cl, ch]:

    normal    min + m <= t <= max - m
    warning   приближение к границе внутри нормы, либо выход за норму без выхода за критику
    critical  t < cl или t > ch

Общий статус оранжереи — худший среди культур активных посадок
(приоритет: critical > warning > normal).
"""

from collections.abc import Iterable
from dataclasses import dataclass
from enum import StrEnum

from app.models import Plant

DEFAULT_CRITICAL_OFFSET_C = 3.0


class ClimateStatus(StrEnum):
    NORMAL = "normal"
    WARNING = "warning"
    CRITICAL = "critical"


SEVERITY = {ClimateStatus.NORMAL: 0, ClimateStatus.WARNING: 1, ClimateStatus.CRITICAL: 2}


@dataclass(frozen=True)
class Thresholds:
    min_c: float
    max_c: float
    warn_margin_c: float
    critical_low_c: float
    critical_high_c: float

    @classmethod
    def from_plant(cls, plant: Plant) -> "Thresholds":
        return cls(
            min_c=plant.min_temp_c,
            max_c=plant.max_temp_c,
            warn_margin_c=plant.warn_margin_c,
            critical_low_c=(
                plant.critical_low_c
                if plant.critical_low_c is not None
                else plant.min_temp_c - DEFAULT_CRITICAL_OFFSET_C
            ),
            critical_high_c=(
                plant.critical_high_c
                if plant.critical_high_c is not None
                else plant.max_temp_c + DEFAULT_CRITICAL_OFFSET_C
            ),
        )


def classify(temperature_c: float, th: Thresholds) -> ClimateStatus:
    t = temperature_c
    if t < th.critical_low_c or t > th.critical_high_c:
        return ClimateStatus.CRITICAL
    if th.min_c + th.warn_margin_c <= t <= th.max_c - th.warn_margin_c:
        return ClimateStatus.NORMAL
    return ClimateStatus.WARNING


def worst(statuses: Iterable[ClimateStatus]) -> ClimateStatus:
    return max(statuses, key=SEVERITY.__getitem__, default=ClimateStatus.NORMAL)


@dataclass(frozen=True)
class PlantClimate:
    plant: Plant
    thresholds: Thresholds
    status: ClimateStatus


@dataclass(frozen=True)
class GreenhouseClimate:
    temperature_c: float
    overall: ClimateStatus
    by_plant: list[PlantClimate]
    deciding_plant: Plant | None


def greenhouse_climate(temperature_c: float, plants: Iterable[Plant]) -> GreenhouseClimate:
    """Оценивает температуру для каждой культуры и выбирает самое строгое отклонение."""
    by_plant = [
        PlantClimate(p, th := Thresholds.from_plant(p), classify(temperature_c, th)) for p in plants
    ]
    if not by_plant:
        return GreenhouseClimate(temperature_c, ClimateStatus.NORMAL, [], None)

    def distance_outside_norm(pc: PlantClimate) -> float:
        th = pc.thresholds
        inner_lo, inner_hi = th.min_c + th.warn_margin_c, th.max_c - th.warn_margin_c
        return max(inner_lo - temperature_c, temperature_c - inner_hi, 0.0)

    deciding = max(by_plant, key=lambda pc: (SEVERITY[pc.status], distance_outside_norm(pc)))
    overall = deciding.status
    return GreenhouseClimate(
        temperature_c,
        overall,
        by_plant,
        deciding.plant if overall != ClimateStatus.NORMAL else None,
    )
