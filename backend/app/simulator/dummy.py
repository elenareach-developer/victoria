"""Виртуальный термометр (TECH_PLAN §3.3).

Это не независимые случайные числа, а временной ряд AR(1) вокруг суточного цикла:

    base(t) = base_c + amplitude_c * sin(2π * (local_hour - 9) / 24)   # пик около 15:00
    d_next  = φ * d_prev + N(0, σ)                                      # отклонение от base
    t       = base(t) + d

При φ = 0.8 соседние точки отличаются плавно, а дисперсия ограничена.
Сценарии warning / critical появятся в Спринте 3.
"""

import math
import random
from collections.abc import Iterator
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from app.core.config import get_settings
from app.models.enums import SensorScenario


class DummyTemperatureSource:
    def __init__(
        self,
        *,
        scenario: SensorScenario = SensorScenario.NORMAL,
        rng: random.Random | None = None,
        timezone: str | None = None,
        base_c: float = 21.5,
        amplitude_c: float = 0.35,
        phi: float = 0.8,
        noise_c: float = 0.08,
        previous_c: float | None = None,
        previous_at: datetime | None = None,
    ) -> None:
        if scenario != SensorScenario.NORMAL:
            raise NotImplementedError(f"Сценарий {scenario} будет реализован в Спринте 3")
        self.scenario = scenario
        self.rng = rng or random.Random()
        self.tz = ZoneInfo(timezone or get_settings().timezone)
        self.base_c = base_c
        self.amplitude_c = amplitude_c
        self.phi = phi
        self.noise_c = noise_c
        self._deviation = 0.0
        if previous_c is not None and previous_at is not None:
            self._deviation = previous_c - self.baseline(previous_at)

    def baseline(self, at: datetime) -> float:
        local = at.astimezone(self.tz)
        hour = local.hour + local.minute / 60
        return self.base_c + self.amplitude_c * math.sin(2 * math.pi * (hour - 9) / 24)

    def read(self, at: datetime) -> float:
        self._deviation = self.phi * self._deviation + self.rng.gauss(0, self.noise_c)
        return round(self.baseline(at) + self._deviation, 1)

    def series(
        self, start: datetime, count: int, interval: timedelta
    ) -> Iterator[tuple[datetime, float]]:
        for i in range(count):
            at = start + i * interval
            yield at, self.read(at)
