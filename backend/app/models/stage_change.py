from datetime import datetime

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, UTCDateTime, utcnow
from app.models.enums import BatchStage


def _stage_enum() -> Enum:
    return Enum(
        BatchStage,
        native_enum=False,
        values_callable=lambda e: [m.value for m in e],
        name="batchstage",
    )


class BatchStageChange(Base):
    """История стадий посадки. Запись с from_stage = NULL — создание посадки."""

    __tablename__ = "batch_stage_changes"

    id: Mapped[int] = mapped_column(primary_key=True)
    batch_id: Mapped[int] = mapped_column(ForeignKey("batches.id", ondelete="CASCADE"), index=True)
    from_stage: Mapped[BatchStage | None] = mapped_column(_stage_enum())
    to_stage: Mapped[BatchStage] = mapped_column(_stage_enum())
    note: Mapped[str] = mapped_column(String(500), default="")
    changed_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
