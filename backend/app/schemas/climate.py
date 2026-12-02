from datetime import datetime

from pydantic import BaseModel

from app.models import SensorScenario, SensorSourceType
from app.schemas.common import ORMModel
from app.services.climate import ClimateStatus


class SensorRead(ORMModel):
    id: str
    name: str
    type: str
    source: SensorSourceType
    unit: str
    interval_minutes: int
    scenario: SensorScenario
    is_active: bool


class ReadingRead(ORMModel):
    sensor_id: str
    timestamp: datetime
    temperature_c: float


class CurrentClimate(BaseModel):
    sensor_id: str
    timestamp: datetime
    temperature_c: float
    status: ClimateStatus


class ThresholdsRead(BaseModel):
    min_c: float
    max_c: float
    warn_margin_c: float
    critical_low_c: float
    critical_high_c: float


class PlantClimateRead(BaseModel):
    plant_id: int
    plant_name: str
    status: ClimateStatus
    thresholds: ThresholdsRead


class ClimateStatusRead(BaseModel):
    sensor_id: str
    timestamp: datetime
    temperature_c: float
    overall: ClimateStatus
    deciding_plant_id: int | None
    by_plant: list[PlantClimateRead]


class ClimateHistory(BaseModel):
    sensor_id: str
    items: list[ReadingRead]
    total: int
    limit: int
    offset: int
    min_c: float | None
    max_c: float | None
    avg_c: float | None
