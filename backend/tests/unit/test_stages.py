from datetime import UTC, datetime

import pytest
from sqlalchemy.orm import Session

from app.core.errors import ConflictError
from app.models import Batch, BatchStage
from app.services.batches import allowed_transitions, change_stage, timeline

S = BatchStage
AT = datetime(2026, 12, 2, 20, tzinfo=UTC)


@pytest.mark.parametrize(
    ("stage", "expected"),
    [
        (S.PREPARING, [S.SOWN, S.GERMINATING, S.GROWING, S.READY, S.COMPLETED]),
        (S.SOWN, [S.PREPARING, S.GERMINATING, S.GROWING, S.READY, S.COMPLETED]),
        (S.GROWING, [S.GERMINATING, S.READY, S.COMPLETED]),
        (S.READY, [S.GROWING, S.COMPLETED]),
        (S.HARVESTED, [S.COMPLETED]),
        (S.COMPLETED, []),
    ],
)
def test_allowed_transitions(stage: BatchStage, expected: list[BatchStage]) -> None:
    assert allowed_transitions(stage) == expected


def test_harvested_never_allowed_manually() -> None:
    for stage in S:
        assert S.HARVESTED not in allowed_transitions(stage)


def _batch(db: Session, code: str) -> Batch:
    return db.query(Batch).filter_by(code=code).one()


def test_change_stage_records_history(seeded_db: Session) -> None:
    b = _batch(seeded_db, "RAD-002")  # growing
    change = change_stage(seeded_db, b, S.READY, at=AT, note="Листочки раскрылись")
    assert b.stage is S.READY
    assert (change.from_stage, change.to_stage, change.note) == (
        S.GROWING,
        S.READY,
        "Листочки раскрылись",
    )


@pytest.mark.parametrize(
    ("code", "to", "error"),
    [
        ("RAD-002", S.SOWN, "INVALID_STAGE_TRANSITION"),  # назад больше чем на шаг
        ("RAD-002", S.GROWING, "INVALID_STAGE_TRANSITION"),  # та же стадия
        ("RAD-002", S.HARVESTED, "HARVEST_REQUIRED"),
        ("SUN-002", S.GROWING, "INVALID_STAGE_TRANSITION"),  # после сбора — только завершить
    ],
)
def test_invalid_transitions(seeded_db: Session, code: str, to: BatchStage, error: str) -> None:
    with pytest.raises(ConflictError) as exc:
        change_stage(seeded_db, _batch(seeded_db, code), to, at=AT)
    assert exc.value.code == error


def test_seeded_history_and_timeline_order(seeded_db: Session) -> None:
    events = timeline(seeded_db, _batch(seeded_db, "SUN-002"))
    stages = [e.to_stage for e in reversed(events) if e.kind != "journal"]
    assert stages == [S.SOWN, S.GERMINATING, S.GROWING, S.READY, S.HARVESTED]
    assert events[-1].kind == "created"
    assert [e.at for e in events] == sorted((e.at for e in events), reverse=True)
    assert {e.title for e in events if e.kind == "journal"} >= {"Посев подсолнечника"}
