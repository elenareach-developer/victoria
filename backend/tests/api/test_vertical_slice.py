"""Вертикальный срез Спринта 1:
создать посадку → получить температуру → определить состояние → записать наблюдение.
"""

from fastapi.testclient import TestClient


def test_vertical_slice(client: TestClient) -> None:
    # 1. Создать посадку
    plants = client.get("/api/v1/plants").json()
    broccoli = next(p for p in plants if p["code_prefix"] == "BRO")
    r = client.post("/api/v1/batches", json={"plant_id": broccoli["id"], "sown_on": "2026-12-02"})
    assert r.status_code == 201, r.text
    batch = r.json()
    assert batch["code"] == "BRO-002"
    assert batch["planned_harvest_on"] == "2026-12-12"
    assert batch["stage"] == "sown"
    assert batch["age_days"] == 0
    assert batch["expected_yield_g"] == 150

    # 2. Получить температуру
    current = client.get("/api/v1/climate/current").json()
    assert current["sensor_id"] == "TEMP-001"
    assert 15 < current["temperature_c"] < 30

    # 3. Определить состояние — новая посадка учитывается в общем статусе
    status = client.get("/api/v1/climate/status").json()
    assert status["overall"] in {"normal", "warning", "critical"}
    assert status["overall"] == current["status"]
    assert broccoli["id"] in {p["plant_id"] for p in status["by_plant"]}

    # 4. Записать наблюдение — температура снимается с датчика автоматически
    r = client.post(
        "/api/v1/journal",
        json={"batch_id": batch["id"], "entry_type": "observation", "title": "Посеяла брокколи"},
    )
    assert r.status_code == 201, r.text
    entry = r.json()
    assert entry["batch"] == {"id": batch["id"], "code": "BRO-002"}
    assert entry["temperature_c"] == current["temperature_c"]

    page = client.get("/api/v1/journal", params={"batch_id": batch["id"]}).json()
    assert page["total"] == 1
    assert page["items"][0]["id"] == entry["id"]
