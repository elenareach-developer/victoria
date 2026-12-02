import random
from datetime import UTC, datetime, timedelta

import pytest

from app.models import SensorScenario
from app.simulator.dummy import DummyTemperatureSource

START = datetime(2026, 12, 1, 12, tzinfo=UTC)
STEP = timedelta(minutes=30)


def _series(seed: int, n: int = 48) -> list[float]:
    src = DummyTemperatureSource(rng=random.Random(seed), timezone="America/New_York")
    return [t for _, t in src.series(START, n, STEP)]


def test_deterministic_with_seed() -> None:
    assert _series(42) == _series(42)
    assert _series(42) != _series(7)


@pytest.mark.parametrize("seed", range(20))
def test_normal_series_is_smooth_and_bounded(seed: int) -> None:
    xs = _series(seed, 48 * 3)
    assert max(abs(a - b) for a, b in zip(xs, xs[1:], strict=False)) < 0.6
    assert min(xs) >= 20.0 and max(xs) <= 23.0


def test_daily_cycle_warmer_in_afternoon() -> None:
    src = DummyTemperatureSource(timezone="America/New_York")
    # 15:00 и 03:00 по Нью-Йорку
    afternoon = src.baseline(datetime(2026, 12, 2, 20, tzinfo=UTC))
    night = src.baseline(datetime(2026, 12, 2, 8, tzinfo=UTC))
    assert afternoon > night


def test_continues_from_previous_reading() -> None:
    src = DummyTemperatureSource(
        rng=random.Random(1), previous_c=23.0, previous_at=START, timezone="America/New_York"
    )
    first = src.read(START + STEP)
    assert abs(first - 23.0) < 0.6  # без скачка к базовой линии


def test_other_scenarios_not_yet_implemented() -> None:
    with pytest.raises(NotImplementedError):
        DummyTemperatureSource(scenario=SensorScenario.CRITICAL)
