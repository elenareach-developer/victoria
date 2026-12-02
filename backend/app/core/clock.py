"""Источник текущего времени.

Все расчёты берут «сейчас» и «сегодня» отсюда, а не из datetime.now(),
чтобы тесты и демо-сценарий были детерминированными.
"""

from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

from app.core.config import get_settings


class Clock:
    def __init__(self, timezone: str | None = None) -> None:
        self.tz = ZoneInfo(timezone or get_settings().timezone)

    def now(self) -> datetime:
        """Текущий момент в UTC (aware)."""
        return datetime.now(UTC)

    def today(self) -> date:
        """Сегодняшняя дата в часовом поясе оранжереи."""
        return self.now().astimezone(self.tz).date()


class FixedClock(Clock):
    """Часы с зафиксированным временем — для тестов и воспроизводимого демо."""

    def __init__(self, at: datetime, timezone: str | None = None) -> None:
        super().__init__(timezone)
        if at.tzinfo is None:
            raise ValueError("FixedClock ожидает aware datetime")
        self._at = at.astimezone(UTC)

    def now(self) -> datetime:
        return self._at


def get_clock() -> Clock:
    return Clock()
