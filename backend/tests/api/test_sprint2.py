from datetime import timedelta

from fastapi.testclient import TestClient

API = "/api/v1"


def _batch(client: TestClient, code: str) -> dict:
    return next(b for b in client.get(f"{API}/batches").json() if b["code"] == code)


def _error(r, status: int, code: str) -> dict:  # noqa: ANN001
    assert r.status_code == status, r.text
    assert r.json()["error"]["code"] == code
    return r.json()["error"]


# ---------- стадии ----------


def test_batch_exposes_allowed_stages(client: TestClient) -> None:
    b = _batch(client, "RAD-002")
    assert b["allowed_stages"] == ["germinating", "ready", "completed"]
    assert _batch(client, "SUN-002")["allowed_stages"] == ["completed"]


def test_full_growth_cycle_to_ready(client: TestClient) -> None:
    """Критерий Спринта 2: вести посадку от посева до «Готово к сбору»."""
    b = client.post(f"{API}/batches", json={"plant_id": 1, "sown_on": "2026-12-02"}).json()
    for stage in ("germinating", "growing", "ready"):
        r = client.patch(f"{API}/batches/{b['id']}/status", json={"stage": stage})
        assert r.status_code == 200, r.text
        assert r.json()["stage"] == stage

    events = client.get(f"{API}/batches/{b['id']}/timeline").json()
    assert [e["to_stage"] for e in reversed(events)] == ["sown", "germinating", "growing", "ready"]
    assert events[-1]["kind"] == "created"


def test_invalid_stage_change(client: TestClient) -> None:
    b = _batch(client, "RAD-002")
    err = _error(
        client.patch(f"{API}/batches/{b['id']}/status", json={"stage": "sown"}),
        409,
        "INVALID_STAGE_TRANSITION",
    )
    assert err["details"]["allowed"] == ["germinating", "ready", "completed"]
    _error(
        client.patch(f"{API}/batches/{b['id']}/status", json={"stage": "harvested"}),
        409,
        "HARVEST_REQUIRED",
    )
    _error(
        client.patch(f"{API}/batches/999/status", json={"stage": "ready"}), 404, "BATCH_NOT_FOUND"
    )


def test_complete_batch_makes_it_inactive(client: TestClient) -> None:
    b = _batch(client, "BRO-001")
    r = client.patch(
        f"{API}/batches/{b['id']}/status", json={"stage": "completed", "note": "Плесень, списано"}
    )
    body = r.json()
    assert (body["stage"], body["is_active"], body["allowed_stages"]) == ("completed", False, [])
    timeline = client.get(f"{API}/batches/{b['id']}/timeline").json()
    assert timeline[0]["text"] == "Плесень, списано"


def test_cannot_create_batch_already_harvested(client: TestClient) -> None:
    _error(
        client.post(
            f"{API}/batches", json={"plant_id": 1, "sown_on": "2026-12-02", "stage": "harvested"}
        ),
        422,
        "INVALID_INITIAL_STAGE",
    )


# ---------- редактирование ----------


def test_update_batch_partial(client: TestClient) -> None:
    b = _batch(client, "RAD-001")
    r = client.put(
        f"{API}/batches/{b['id']}", json={"trays": 2, "notes": "Для заказа миссис Хадсон"}
    )
    body = r.json()
    assert (body["trays"], body["expected_yield_g"]) == (2, 360)
    assert body["seed_amount_g"] == 50  # 25 г на лоток × 2 — пересчитано автоматически
    assert body["notes"] == "Для заказа миссис Хадсон"
    assert body["sown_on"] == b["sown_on"]  # не тронули


def test_update_sown_on_shifts_planned_harvest(client: TestClient) -> None:
    b = _batch(client, "RAD-001")  # 01.12 → 09.12
    body = client.put(f"{API}/batches/{b['id']}", json={"sown_on": "2026-11-30"}).json()
    assert body["planned_harvest_on"] == "2026-12-08"
    body = client.put(
        f"{API}/batches/{b['id']}",
        json={"sown_on": "2026-11-29", "planned_harvest_on": "2026-12-10"},
    ).json()
    assert body["planned_harvest_on"] == "2026-12-10"


def test_update_trays_keeps_explicit_seed_amount(client: TestClient) -> None:
    b = _batch(client, "RAD-001")
    body = client.put(f"{API}/batches/{b['id']}", json={"trays": 3, "seed_amount_g": 70}).json()
    assert (body["trays"], body["seed_amount_g"]) == (3, 70)


def test_update_batch_validation(client: TestClient) -> None:
    b = _batch(client, "RAD-001")
    _error(
        client.put(f"{API}/batches/{b['id']}", json={"planned_harvest_on": "2026-11-01"}),
        422,
        "VALIDATION_ERROR",
    )
    _error(client.put(f"{API}/batches/{b['id']}", json={"trays": 0}), 422, "VALIDATION_ERROR")
    _error(client.put(f"{API}/batches/999", json={"trays": 1}), 404, "BATCH_NOT_FOUND")


# ---------- история ----------


def test_timeline_merges_journal(client: TestClient) -> None:
    b = _batch(client, "RAD-001")
    events = client.get(f"{API}/batches/{b['id']}/timeline").json()
    kinds = [e["kind"] for e in events]
    assert kinds.count("journal") == 2  # посев + первые всходы
    assert kinds[-1] == "created"
    first_sprouts = next(e for e in events if e["title"] == "Первые всходы")
    assert first_sprouts["entry_type"] == "observation"
    assert first_sprouts["journal_id"] is not None


# ---------- главная ----------


def test_dashboard(client: TestClient) -> None:
    d = client.get(f"{API}/dashboard").json()
    assert d["owner_name"] == "леди Элеонора"
    assert d["today"] == "2026-12-02"
    cards = d["cards"]
    assert cards["plants_count"] == 3
    assert cards["active_batches"] == 4
    assert cards["expected_yield_g"] == 760  # считается из данных, а не 850 из макета
    assert cards["revenue_cents"] is None
    assert cards["temperature_c"] == d["climate"]["temperature_c"]
    assert cards["climate_status"] == d["climate"]["overall"]

    assert len(d["temperature_24h"]) == 48
    assert [u["code"] for u in d["upcoming_harvests"]] == [
        "RAD-002",
        "SUN-001",
        "BRO-001",
        "RAD-001",
    ]
    assert d["upcoming_harvests"][0]["days_to_harvest"] == 1
    assert d["recent_journal"][0]["title"] == "Первые всходы"
    assert len(d["recent_journal"]) == 5


def test_dashboard_attention_for_due_harvest(client: TestClient, clock) -> None:  # noqa: ANN001
    clock._at += timedelta(days=4)  # 6 декабря: RAD-002 просрочен на 3 дня
    attention = client.get(f"{API}/dashboard").json()["attention"]
    rad = next(a for a in attention if a["kind"] == "harvest_due" and "RAD-002" in a["title"])
    assert rad["severity"] == "critical"
    assert "просрочен на 3" in rad["message"]
    assert attention[0]["severity"] == "critical"  # критичное — первым


def test_dashboard_climate_attention(client: TestClient, seeded_db) -> None:  # noqa: ANN001
    from app.models import SensorReading

    last = seeded_db.query(SensorReading).order_by(SensorReading.timestamp.desc()).first()
    last.temperature_c = 20.4  # подсолнечнику холодно (комфорт 21–24)
    seeded_db.commit()
    d = client.get(f"{API}/dashboard").json()
    assert d["cards"]["climate_status"] == "warning"
    sun = next(a for a in d["attention"] if a["kind"] == "climate" and a["plant_id"] == 3)
    assert "холоднее" in sun["message"] and "SUN-001" in sun["message"]
