from typing import Self

from pydantic import BaseModel, Field, model_validator

from app.schemas.common import ORMModel


class PlantBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    variety: str = Field(default="", max_length=100)
    code_prefix: str = Field(
        pattern=r"^[A-Z]{2,5}$", description="Префикс кодов посадок, например RAD"
    )
    description: str = ""
    image_url: str | None = None
    growing_days: int = Field(ge=1, le=120)
    growing_days_min: int = Field(ge=1, le=120)
    growing_days_max: int = Field(ge=1, le=120)
    min_temp_c: float = Field(ge=-10, le=50)
    max_temp_c: float = Field(ge=-10, le=50)
    warn_margin_c: float = Field(default=1.0, ge=0, le=10)
    critical_low_c: float | None = Field(default=None, ge=-20, le=60)
    critical_high_c: float | None = Field(default=None, ge=-20, le=60)
    light_requirements: str = ""
    care_instructions: str = ""
    expected_yield_per_tray_g: int = Field(ge=0)
    seed_per_tray_g: int = Field(ge=0)

    @model_validator(mode="after")
    def check_ranges(self) -> Self:
        if not self.growing_days_min <= self.growing_days <= self.growing_days_max:
            raise ValueError("Нужно growing_days_min <= growing_days <= growing_days_max")
        if self.min_temp_c >= self.max_temp_c:
            raise ValueError("min_temp_c должна быть меньше max_temp_c")
        if 2 * self.warn_margin_c > self.max_temp_c - self.min_temp_c:
            raise ValueError("Зона «Внимание» шире самой нормы: уменьшите warn_margin_c")
        if self.critical_low_c is not None and self.critical_low_c > self.min_temp_c:
            raise ValueError("critical_low_c не может быть выше min_temp_c")
        if self.critical_high_c is not None and self.critical_high_c < self.max_temp_c:
            raise ValueError("critical_high_c не может быть ниже max_temp_c")
        return self


class PlantCreate(PlantBase):
    pass


class PlantUpdate(PlantBase):
    pass


class PlantRead(PlantBase, ORMModel):
    id: int
    critical_low_c: float | None = None
    critical_high_c: float | None = None
