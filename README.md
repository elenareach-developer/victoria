# Winter Garden · Зимний сад

Интерактивная цифровая оранжерея молодой дамы XIX века, которая выращивает микрозелень,
ведёт садовый дневник и превращает увлечение в маленький бизнес.

React + TypeScript · Python + FastAPI · SQLite · виртуальный датчик температуры.

- Техническое задание → технический план: [`docs/TECH_PLAN.md`](docs/TECH_PLAN.md)
- Статус: **Спринт 1 — фундамент и вертикальный срез** ✅

## Быстрый старт

Нужны Python 3.12+ и Node 22+.

```bash
make install
make seed          # миграции + демо-данные «Первый урожай леди Элеоноры»
make dev-backend   # http://localhost:8000/docs — Swagger
make dev-frontend  # http://localhost:5173
```

Тесты и линтеры: `make test`, `make lint`. После изменения API: `make types`.

## Что уже работает (Спринт 1)

Сквозной сценарий: **создать посадку → получить температуру → определить состояние → записать наблюдение**.

| API `/api/v1` | |
|---|---|
| `GET /health` | проверка backend |
| `GET/POST /plants`, `GET/PUT/DELETE /plants/{id}` | культуры |
| `GET /batches?stage=&plant_id=&active=`, `GET /batches/{id}`, `POST /batches` | посадки с возрастом, прогрессом и прогнозом |
| `GET /climate/current`, `/climate/status`, `/climate/history`, `/climate/thresholds` | климат |
| `GET /sensors` | датчики |
| `GET/POST /journal`, `GET /journal/{id}` | дневник (фильтры, пагинация) |

Ошибки всегда в одном формате: `{"error": {"code", "message", "details"}}`.

## Как устроено

- **Расчёты только в Python** (`backend/app/services/`): возраст и прогноз посадки, климат-статус
  по самой строгой культуре. React только показывает.
- **Виртуальный датчик** (`backend/app/simulator/`) — временной ряд AR(1) с суточным циклом,
  а не случайные числа. При чтении он «догоняет» время, так что показания всегда свежие.
  Будущий ESP32 реализует тот же интерфейс `SensorSource`.
- Время хранится в UTC, температура в °C, деньги (с Спринта 4) — в центах.
- TS-типы фронта генерируются из OpenAPI backend (`frontend/src/types/api.ts`).

## Структура

```
backend/   FastAPI: api/ · services/ · models/ · schemas/ · simulator/ · seed/ · alembic/ · tests/
frontend/  Vite + React: pages/ · components/ · hooks/ · services/ · types/ · utils/
docs/      технический план
```
