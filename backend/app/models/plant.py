from sqlalchemy import Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class Plant(Base):
    """Справочник культур."""

    __tablename__ = "plants"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    variety: Mapped[str] = mapped_column(String(100), default="")
    code_prefix: Mapped[str] = mapped_column(String(5), unique=True)
    description: Mapped[str] = mapped_column(Text, default="")
    image_url: Mapped[str | None] = mapped_column(String(500))

    growing_days: Mapped[int] = mapped_column(Integer)
    growing_days_min: Mapped[int] = mapped_column(Integer)
    growing_days_max: Mapped[int] = mapped_column(Integer)

    # Границы нормы, ширина зоны «Внимание» внутри нормы и критические границы.
    min_temp_c: Mapped[float] = mapped_column(Float)
    max_temp_c: Mapped[float] = mapped_column(Float)
    warn_margin_c: Mapped[float] = mapped_column(Float, default=1.0)
    critical_low_c: Mapped[float | None] = mapped_column(Float)
    critical_high_c: Mapped[float | None] = mapped_column(Float)

    light_requirements: Mapped[str] = mapped_column(Text, default="")
    care_instructions: Mapped[str] = mapped_column(Text, default="")
    expected_yield_per_tray_g: Mapped[int] = mapped_column(Integer)
    seed_per_tray_g: Mapped[int] = mapped_column(Integer)

    batches: Mapped[list["Batch"]] = relationship(back_populates="plant")  # noqa: F821
