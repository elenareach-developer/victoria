from fastapi.testclient import TestClient

API = "/api/v1"


def _error(r, status: int, code: str) -> None:  # noqa: ANN001
    assert r.status_code == status, r.text
    assert r.json()["error"]["code"] == code


def test_health(client: TestClient) -> None:
    body = client.get(f"{API}/health").json()
    assert body["status"] == "ok"
    assert body["today"] == "2026-12-02"


# ---------- plants ----------


def test_plants_seeded(client: TestClient) -> None:
    plants = client.get(f"{API}/plants").json()
    assert [p["name"] for p in plants] == ["Редис", "Брокколи", "Подсолнечник"]
    assert plants[0]["expected_yield_per_tray_g"] == 180


def test_plant_crud_and_validation(client: TestClient) -> None:
    payload = {
        "name": "Горох",
        "variety": "Speckled",
        "code_prefix": "PEA",
        "growing_days": 12,
        "growing_days_min": 10,
        "growing_days_max": 14,
        "min_temp_c": 16,
        "max_temp_c": 22,
        "expected_yield_per_tray_g": 200,
        "seed_per_tray_g": 80,
    }
    r = client.post(f"{API}/plants", json=payload)
    assert r.status_code == 201
    pid = r.json()["id"]

    _error(client.post(f"{API}/plants", json=payload), 409, "PLANT_PREFIX_TAKEN")
    _error(
        client.post(f"{API}/plants", json={**payload, "code_prefix": "XX", "min_temp_c": 30}),
        422,
        "VALIDATION_ERROR",
    )

    r = client.put(f"{API}/plants/{pid}", json={**payload, "name": "Горох сахарный"})
    assert r.json()["name"] == "Горох сахарный"

    assert client.delete(f"{API}/plants/{pid}").status_code == 204
    _error(client.get(f"{API}/plants/{pid}"), 404, "PLANT_NOT_FOUND")


def test_cannot_delete_plant_with_batches(client: TestClient) -> None:
    _error(client.delete(f"{API}/plants/1"), 409, "PLANT_HAS_BATCHES")


# ---------- batches ----------


def test_batches_demo_state(client: TestClient) -> None:
    batches = {b["code"]: b for b in client.get(f"{API}/batches").json()}
    assert len(batches) == 7
    rad1 = batches["RAD-001"]
    assert (rad1["stage"], rad1["sown_on"], rad1["age_days"]) == ("germinating", "2026-12-01", 1)
    assert rad1["planned_harvest_on"] == "2026-12-09"
    assert rad1["plant"]["name"] == "Редис"

    active = client.get(f"{API}/batches", params={"active": "true"}).json()
    assert sorted(b["code"] for b in active) == ["BRO-001", "RAD-001", "RAD-002", "SUN-001"]
    assert sum(b["expected_yield_g"] for b in active) == 760


def test_batch_filters(client: TestClient) -> None:
    growing = client.get(f"{API}/batches", params={"stage": "growing"}).json()
    assert {b["code"] for b in growing} == {"RAD-002", "SUN-001", "BRO-001"}
    sun = client.get(f"{API}/batches", params={"plant_id": 3}).json()
    assert {b["code"] for b in sun} == {"SUN-001", "SUN-002"}


def test_batch_errors(client: TestClient) -> None:
    _error(client.get(f"{API}/batches/999"), 404, "BATCH_NOT_FOUND")
    _error(
        client.post(f"{API}/batches", json={"plant_id": 999, "sown_on": "2026-12-02"}),
        404,
        "PLANT_NOT_FOUND",
    )
    _error(
        client.post(
            f"{API}/batches",
            json={"plant_id": 1, "sown_on": "2026-12-02", "planned_harvest_on": "2026-12-01"},
        ),
        422,
        "VALIDATION_ERROR",
    )
    _error(
        client.post(
            f"{API}/batches", json={"plant_id": 1, "sown_on": "2026-12-02", "stage": "flowering"}
        ),
        422,
        "VALIDATION_ERROR",
    )


# ---------- climate ----------


def test_climate_history_seeded(client: TestClient) -> None:
    h = client.get(f"{API}/climate/history").json()
    assert h["total"] == 48
    assert len(h["items"]) == 48
    ts = [i["timestamp"] for i in h["items"]]
    assert ts == sorted(ts)
    assert ts[-1] == "2026-12-02T20:00:00Z"  # 15:00 по Нью-Йорку в UTC
    assert h["min_c"] <= h["avg_c"] <= h["max_c"]


def test_climate_history_pagination(client: TestClient) -> None:
    page = client.get(f"{API}/climate/history", params={"limit": 10, "offset": 0}).json()
    older = client.get(f"{API}/climate/history", params={"limit": 10, "offset": 10}).json()
    assert len(page["items"]) == 10
    assert older["items"][-1]["timestamp"] < page["items"][0]["timestamp"]


def test_status_matches_thresholds(client: TestClient) -> None:
    s = client.get(f"{API}/climate/status").json()
    assert {p["plant_name"] for p in s["by_plant"]} == {"Редис", "Брокколи", "Подсолнечник"}
    if s["overall"] == "normal":
        assert s["deciding_plant_id"] is None
    else:
        assert s["deciding_plant_id"] is not None


def test_catch_up_generates_missing_readings(client: TestClient, clock) -> None:  # noqa: ANN001
    from datetime import timedelta

    clock._at += timedelta(hours=2)
    current = client.get(f"{API}/climate/current").json()
    assert current["timestamp"] == "2026-12-02T22:00:00Z"
    assert client.get(f"{API}/climate/history").json()["total"] == 52


def test_unknown_sensor(client: TestClient) -> None:
    _error(
        client.get(f"{API}/climate/current", params={"sensor_id": "NOPE"}), 404, "SENSOR_NOT_FOUND"
    )


def test_sensors_and_thresholds(client: TestClient) -> None:
    sensors = client.get(f"{API}/sensors").json()
    assert sensors[0]["id"] == "TEMP-001" and sensors[0]["source"] == "dummy"
    th = client.get(f"{API}/climate/thresholds").json()
    assert th[2]["thresholds"]["critical_low_c"] == 17.0


# ---------- journal ----------


def test_journal_seeded_and_filters(client: TestClient) -> None:
    page = client.get(f"{API}/journal").json()
    assert page["total"] == 10
    dates = [i["occurred_at"] for i in page["items"]]
    assert dates == sorted(dates, reverse=True)
    assert page["items"][0]["title"] == "Первые всходы"

    problems = client.get(f"{API}/journal", params={"type": "problem"}).json()
    assert problems["total"] == 1 and problems["items"][0]["batch"] is None

    two = client.get(f"{API}/journal", params={"limit": 2, "offset": 2}).json()
    assert len(two["items"]) == 2 and two["total"] == 10

    since = client.get(f"{API}/journal", params={"from": "2026-12-01T00:00:00Z"}).json()
    assert 0 < since["total"] < 10


def test_journal_explicit_temperature_and_errors(client: TestClient) -> None:
    r = client.post(
        f"{API}/journal",
        json={"entry_type": "measurement", "title": "Замер", "temperature_c": 19.5},
    )
    assert r.status_code == 201 and r.json()["temperature_c"] == 19.5
    assert client.get(f"{API}/journal/{r.json()['id']}").json()["title"] == "Замер"
    _error(client.get(f"{API}/journal/999"), 404, "JOURNAL_ENTRY_NOT_FOUND")
    _error(
        client.post(f"{API}/journal", json={"entry_type": "gossip", "title": "x"}),
        422,
        "VALIDATION_ERROR",
    )
    _error(
        client.post(f"{API}/journal", json={"entry_type": "observation", "title": ""}),
        422,
        "VALIDATION_ERROR",
    )


def test_unknown_route_uses_error_format(client: TestClient) -> None:
    _error(client.get(f"{API}/nope"), 404, "NOT_FOUND")
