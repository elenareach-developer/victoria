from datetime import date, datetime

from sqlalchemy import Date, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, UTCDateTime, utcnow
from app.models.enums import BatchStage
from app.models.plant import Plant


class Batch(Base):
    """Посадка — центральная сущность учёта: выращивание и бизнес связаны через неё."""

    __tablename__ = "batches"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(20), unique=True)
    plant_id: Mapped[int] = mapped_column(ForeignKey("plants.id", ondelete="RESTRICT"), index=True)
    sown_on: Mapped[date] = mapped_column(Date)
    stage: Mapped[BatchStage] = mapped_column(
        Enum(BatchStage, native_enum=False, values_callable=lambda e: [m.value for m in e]),
        default=BatchStage.SOWN,
    )
    trays: Mapped[int] = mapped_column(Integer, default=1)
    tray_size_cm: Mapped[str] = mapped_column(String(20), default="20×30")
    seed_amount_g: Mapped[int] = mapped_column(Integer)
    planned_harvest_on: Mapped[date] = mapped_column(Date)
    notes: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow)

    plant: Mapped[Plant] = relationship(back_populates="batches", lazy="joined")
