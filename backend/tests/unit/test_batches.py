from datetime import UTC, date, datetime, timedelta

from sqlalchemy.orm import Session

from app.models import Batch, BatchStage, Plant
from app.services.batches import active_plants, compute_metrics, create_batch, next_code

TODAY = date(2026, 12, 2)
NOW = datetime(2026, 12, 2, 20, tzinfo=UTC)


def _radish() -> Plant:
    return Plant(
        name="Редис",
        code_prefix="RAD",
        growing_days=8,
        expected_yield_per_tray_g=180,
        seed_per_tray_g=25,
    )


def _batch(days_ago: int, stage: BatchStage = BatchStage.GROWING, trays: int = 1) -> Batch:
    sown = TODAY - timedelta(days=days_ago)
    return Batch(
        plant=_radish(),
        sown_on=sown,
        planned_harvest_on=sown + timedelta(days=8),
        stage=stage,
        trays=trays,
    )


def test_metrics_for_young_batch() -> None:
    m = compute_metrics(_batch(1), TODAY)
    assert (m.age_days, m.days_to_harvest, m.progress) == (1, 7, 0.125)
    assert m.expected_yield_g == 180
    assert m.is_active and not m.harvest_due


def test_metrics_overdue_and_multi_tray() -> None:
    m = compute_metrics(_batch(10, trays=2), TODAY)
    assert m.days_to_harvest == -2
    assert m.progress == 1.0
    assert m.expected_yield_g == 360
    assert m.harvest_due


def test_harvested_batch_is_inactive() -> None:
    m = compute_metrics(_batch(10, BatchStage.HARVESTED), TODAY)
    assert not m.is_active and not m.harvest_due


def test_future_sowing_has_zero_age() -> None:
    assert compute_metrics(_batch(-2), TODAY).age_days == 0


def test_create_batch_defaults_and_codes(seeded_db: Session) -> None:
    radish = seeded_db.query(Plant).filter_by(code_prefix="RAD").one()
    assert next_code(seeded_db, "RAD") == "RAD-003"
    b = create_batch(seeded_db, plant=radish, sown_on=TODAY, trays=2, created_at=NOW)
    assert b.code == "RAD-003"
    assert b.planned_harvest_on == TODAY + timedelta(days=8)
    assert b.seed_amount_g == 50
    assert next_code(seeded_db, "ZZZ") == "ZZZ-001"


def test_active_plants_ignore_harvested(seeded_db: Session) -> None:
    for b in seeded_db.query(Batch).join(Plant).filter(Plant.code_prefix != "SUN"):
        b.stage = BatchStage.COMPLETED
    seeded_db.flush()
    assert [p.code_prefix for p in active_plants(seeded_db)] == ["SUN"]
