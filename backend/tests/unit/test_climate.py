import pytest

from app.models import Plant
from app.services.climate import ClimateStatus, Thresholds, classify, greenhouse_climate, worst

N, W, C = ClimateStatus.NORMAL, ClimateStatus.WARNING, ClimateStatus.CRITICAL

# Редис: норма 18–24, отступ 1 → «чистая» норма 19–23, критика <15 и >27.
RADISH = Thresholds(min_c=18, max_c=24, warn_margin_c=1, critical_low_c=15, critical_high_c=27)


@pytest.mark.parametrize(
    ("t", "expected"),
    [
        (21.0, N),
        (19.0, N),  # ровно min + m — ещё норма
        (23.0, N),  # ровно max - m — ещё норма
        (18.9, W),  # приближение к нижней границе
        (23.1, W),  # приближение к верхней границе
        (18.0, W),
        (24.0, W),
        (16.0, W),  # вне нормы, но не критично
        (15.0, W),  # ровно критическая граница — ещё «внимание»
        (27.0, W),
        (14.9, C),
        (27.1, C),
        (35.0, C),
    ],
)
def test_classify_boundaries(t: float, expected: ClimateStatus) -> None:
    assert classify(t, RADISH) is expected


def test_worst_priority() -> None:
    assert worst([N, W, N]) is W
    assert worst([W, C, N]) is C
    assert worst([]) is N


def _plant(pid: int, lo: float, hi: float, **kw) -> Plant:  # noqa: ANN003
    return Plant(id=pid, name=f"p{pid}", min_temp_c=lo, max_temp_c=hi, warn_margin_c=1.0, **kw)


def test_default_critical_offsets() -> None:
    th = Thresholds.from_plant(_plant(1, 20, 25))
    assert (th.critical_low_c, th.critical_high_c) == (17, 28)
    th = Thresholds.from_plant(_plant(1, 20, 25, critical_low_c=19, critical_high_c=26))
    assert (th.critical_low_c, th.critical_high_c) == (19, 26)


def test_greenhouse_uses_strictest_plant() -> None:
    radish, sunflower = _plant(1, 18, 24), _plant(3, 20, 25)
    gh = greenhouse_climate(20.5, [radish, sunflower])
    assert gh.overall is W
    assert gh.deciding_plant is sunflower
    assert [pc.status for pc in gh.by_plant] == [N, W]


def test_greenhouse_all_normal_has_no_deciding_plant() -> None:
    gh = greenhouse_climate(21.5, [_plant(1, 18, 24), _plant(3, 20, 25)])
    assert gh.overall is N
    assert gh.deciding_plant is None


def test_greenhouse_picks_largest_deviation_among_equal_status() -> None:
    a, b = _plant(1, 18, 24), _plant(2, 18, 23)
    gh = greenhouse_climate(26.5, [a, b])  # a: warning (26.5 ≤ 27), b: critical (> 26)
    assert gh.overall is C
    assert gh.deciding_plant is b
