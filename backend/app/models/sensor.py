from datetime import datetime

from sqlalchemy import Boolean, Enum, Float, ForeignKey, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, UTCDateTime
from app.models.enums import SensorScenario, SensorSourceType


def _enum(e):  # noqa: ANN001, ANN202
    return Enum(e, native_enum=False, values_callable=lambda x: [m.value for m in x])


class Sensor(Base):
    """Источник измерений. Dummy и будущий ESP32 пишут одинаковые SensorReading."""

    __tablename__ = "sensors"

    id: Mapped[str] = mapped_column(String(30), primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    type: Mapped[str] = mapped_column(String(30), default="temperature")
    source: Mapped[SensorSourceType] = mapped_column(
        _enum(SensorSourceType), default=SensorSourceType.DUMMY
    )
    unit: Mapped[str] = mapped_column(String(5), default="C")
    interval_minutes: Mapped[int] = mapped_column(Integer, default=30)
    scenario: Mapped[SensorScenario] = mapped_column(
        _enum(SensorScenario), default=SensorScenario.NORMAL
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class SensorReading(Base):
    __tablename__ = "sensor_readings"
    __table_args__ = (Index("ix_sensor_readings_sensor_ts", "sensor_id", "timestamp"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    sensor_id: Mapped[str] = mapped_column(ForeignKey("sensors.id", ondelete="CASCADE"))
    timestamp: Mapped[datetime] = mapped_column(UTCDateTime)
    temperature_c: Mapped[float] = mapped_column(Float)
