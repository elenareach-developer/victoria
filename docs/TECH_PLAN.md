# Winter Garden / «Зимний сад» — технический план MVP

> Источник: «Техническое задание: Зимний сад (Winter Garden)», Google Doc.
> Этот документ переводит ТЗ в план реализации: архитектура, модель данных, контракты API,
> алгоритмы, порядок работ и открытые вопросы. Всё, что в ТЗ не определено и пришлось
> решить, помечено **[решение]**, — это предложения, их можно поменять.

---

## 0. Коротко

| Что | Как |
|---|---|
| Frontend | React 18 + TypeScript + Vite, Material UI (своя викторианская тема), Recharts, React Router, Axios |
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic |
| БД | SQLite (файл `backend/winter_garden.db`) |
| Тесты | Pytest (backend), Vitest + Testing Library (frontend) |
| Данные | Seed-скрипт с демо-вселенной «Первый урожай леди Элеоноры» |
| Датчик | Dummy Sensor — генератор реалистичного временного ряда, 3 сценария |
| AI / IoT | Не делаем, но оставляем точки расширения (`SensorSource`, `POST /sensors/readings`) |
| Язык UI | Русский; температура °C / °F; валюта USD |

**Главный принцип из ТЗ:** все расчёты — в Python. React только отображает и отправляет действия.

**Порядок работ:** сначала один сквозной вертикальный сценарий
*создать посадку → получить температуру → определить состояние → записать наблюдение*,
и только потом расширение до 7 экранов и бизнес-модуля.

---

## 1. Архитектура

```
┌──────────── React (frontend) ────────────┐        ┌──────────────── FastAPI (backend) ────────────────┐
│ pages/  → hooks/ (useQuery-подобные)     │  HTTP  │ api/ (роутеры, /api/v1)                           │
│        → services/api.ts (Axios)         │ ─────▶ │   ↓                                               │
│ types/ (сгенерированы из OpenAPI)        │  JSON  │ services/ (бизнес-логика, расчёты, статусы)       │
│ utils/ (форматирование °C/°F, $, дат)    │        │   ↓                     ↑                         │
└──────────────────────────────────────────┘        │ models/ (SQLAlchemy)  simulator/ (Dummy Sensor)   │
                                                    │   ↓                                               │
                                                    │ SQLite                                            │
                                                    └───────────────────────────────────────────────────┘
```

Слои backend:

- `api/` — только HTTP: парсинг, валидация (Pydantic-схемы из `schemas/`), коды ответов. Без логики.
- `services/` — вся предметная логика: возраст посадки, прогноз, климат-статус, склад, себестоимость, аналитика. Чистые функции там, где возможно, — их легко тестировать.
- `models/` — ORM-модели.
- `simulator/` — генератор показаний. Реализует общий интерфейс `SensorSource`, такой же будет у будущего ESP32.
- `seed/` — загрузка демо-данных (идемпотентно: `python -m app.seed --reset`).

Конвенции **[решение]**:

- Все даты-время хранятся в **UTC** (`datetime` с tz), отдаются в ISO 8601 с `Z`. Фронт переводит в локальное время.
- Даты посева/сбора — `date` (без времени).
- Температура хранится только в **°C** (float, 1 знак). Конвертация в °F — на фронте, в `utils/temperature.ts` (это форматирование, а не бизнес-расчёт). Пороги в настройках вводятся в выбранных единицах, но в API уходят в °C.
- Деньги — **целые центы** (`amount_cents: int`), чтобы не ловить ошибки float. На фронте — `formatUSD()`.
- Вес — целые граммы.
- Человекочитаемые коды посадок (`RAD-001`) — отдельное поле `code`, первичный ключ — целочисленный `id`.

---

## 2. Модель данных

### 2.1. ER-схема

```
Plant 1──* Batch 1──* Observation
                │ 1──* Harvest 1──* InventoryMovement
                │ 1──* Expense (прямые затраты партии)
Sensor 1──* SensorReading
Order 1──* OrderItem *──1 Product *──1 Plant
OrderItem ──* InventoryMovement (списание при продаже)
Settings (одна строка)
```

### 2.2. Таблицы

**Plant** — справочник культур
| Поле | Тип | Примечание |
|---|---|---|
| id | int PK | |
| name | str | «Редис» |
| variety | str | «Sango» |
| description | text | |
| image_url | str? | |
| growing_days | int | ориентир сбора, 8 |
| growing_days_min / max | int | 7 / 10 |
| min_temp_c / max_temp_c | float | граница **нормы** |
| warn_margin_c | float | **[решение]** ширина зоны «Внимание» внутри нормы, по умолчанию 1.0 |
| critical_low_c / critical_high_c | float? | если не заданы → `min - 3`, `max + 3` **[решение]** |
| light_requirements | text | |
| care_instructions | text | |
| expected_yield_per_tray_g | int | 180 |
| seed_per_tray_g | int | норма высева |

**Batch** — посадка (центральная сущность учёта)
| Поле | Тип | Примечание |
|---|---|---|
| id | int PK | |
| code | str unique | RAD-001, генерируется: префикс культуры + счётчик |
| plant_id | FK Plant | |
| sown_on | date | |
| stage | enum | `preparing, sown, germinating, growing, ready, harvested, completed` |
| trays | int | по умолчанию 1 |
| tray_size_cm | str | «20×30» |
| seed_amount_g | int | |
| planned_harvest_on | date | вычисляется при создании = sown_on + growing_days, можно переопределить |
| notes | text | |
| created_at / updated_at | datetime | |

Переходы стадий **[решение]**: только вперёд по списку, кроме возврата на одну стадию назад (исправление ошибки). `harvested` выставляется только через `POST /batches/{id}/harvest`. `ready` — вручную, но фронт подсвечивает «пора собирать», когда `today >= planned_harvest_on`.

**Sensor** — `id (str, "TEMP-001")`, `name`, `type ("temperature")`, `source ("dummy" | "esp32")`, `unit ("C")`, `interval_minutes (30)`, `scenario ("normal" | "warning" | "critical")`, `is_active`.

**SensorReading** — `id`, `sensor_id FK`, `timestamp (UTC)`, `temperature_c`. Индекс `(sensor_id, timestamp)`.

**Observation** (дневник) — `id`, `batch_id FK?` (запись может быть общей), `entry_type enum: sowing, watering, measurement, observation, problem, photo, harvest, finance`, `title`, `text`, `photo_url?`, `temperature_c?` (снимок температуры на момент записи), `occurred_at`, `created_at`.

**Harvest** — `id`, `batch_id FK`, `harvested_on`, `weight_g`, `waste_g` (потери при сборе), `notes`.

**Product** — `id`, `plant_id FK`, `name` («Микрозелень редиса, 50 г»), `package_weight_g` **[решение: 50 г]**, `price_cents`.

**InventoryMovement** — склад как журнал движений (не храним «остаток» числом — считаем суммой):
`id`, `plant_id`, `batch_id`, `kind enum: harvest_in, sale_out, spoilage_out, adjustment`, `weight_g (±)`, `cost_cents (±)`, `harvest_id?`, `order_item_id?`, `created_at`.

**Expense** — `id`, `category enum: seeds, substrate, containers, packaging, electricity, other`, `description`, `amount_cents`, `spent_on`, `batch_id FK?` (NULL = общий расход оранжереи), `plant_id FK?` (для семян, купленных под культуру).

**Order** — `id`, `customer_name`, `ordered_on`, `status enum: new, confirmed, delivered, paid, cancelled`.
**OrderItem** — `id`, `order_id`, `product_id`, `quantity`, `unit_price_cents` (фиксируем цену на момент заказа), `cogs_cents` (себестоимость, заполняется при списании со склада).

**Settings** (singleton) — `greenhouse_name`, `owner_name`, `temperature_unit ("C"|"F")`, `currency ("USD")`, `timezone`, `simulator_enabled`, `simulator_interval_minutes`.

Миграции — Alembic с первого дня, чтобы потом спокойно перейти на PostgreSQL.

---

## 3. Бизнес-логика (`backend/app/services/`)

### 3.1. Посадка — `batches.py`
- `age_days = today - sown_on` (`today` берётся через инжектируемые часы `clock.today()`, чтобы тесты и демо были детерминированы).
- `days_to_harvest = planned_harvest_on - today`.
- `progress = clamp(age_days / growing_days, 0, 1)` — для прогресс-бара.
- `expected_yield_g = plant.expected_yield_per_tray_g * trays`; после сбора → фактический `sum(harvest.weight_g)`.

### 3.2. Климат-статус — `climate.py`
Для культуры с нормой `[min, max]`, отступом `m` и критическими границами `[cl, ch]`:

| Статус | Условие |
|---|---|
| `normal` | `min + m ≤ t ≤ max − m` |
| `warning` | `min ≤ t < min + m` или `max − m < t ≤ max`, **или** `cl ≤ t < min`, `max < t ≤ ch` **[решение: выход за норму, но не за критику — тоже «внимание»]** |
| `critical` | `t < cl` или `t > ch` |

Общий статус оранжереи = худший статус среди культур **активных** посадок (`stage ∉ {harvested, completed}`). Приоритет `critical > warning > normal`. Ответ содержит, какая культура определила статус — для блока «Растения, требующие внимания».

> ⚠️ В ТЗ: «Критично — выход за допустимый диапазон», «Внимание — приближение к границе». Если понимать буквально, то выход за норму даже на 0.1° уже критичен, а зоны между нормой и критикой нет. Таблица выше — компромисс, см. открытые вопросы.

### 3.3. Dummy Sensor — `simulator/`
Интерфейс:
```python
class SensorSource(Protocol):
    def read(self, at: datetime) -> float: ...
```
`DummyTemperatureSource` — модель **AR(1) с суточным циклом**:
```
base(t)   = 21.0 + 1.5 * sin(2π * (hour - 9) / 24)        # теплее днём
t_next    = base + φ * (t_prev - base_prev) + N(0, 0.15)   # φ = 0.8, плавно
```
Сценарии (переключаются `PATCH /sensors/{id}` → `scenario`):
- `normal` — как выше.
- `warning` — добавляется дрейф +0.15°/шаг до упора в зону «Внимание» (≈ max − 0.5).
- `critical` — скачок +4…5° за 1–2 шага (например, «печь перетопили»), затем медленное возвращение.

Генерация:
- seed: 48 точек за последние 24 ч (каждые 30 мин) с `random.Random(seed=42)` — детерминированно.
- в рантайме: фоновая задача FastAPI (`lifespan` + `asyncio`), каждые N минут пишет точку; плюс `POST /sensors/simulate` для мгновенной точки в демо. **[решение]** Для демо интервал можно уменьшить в настройках до 10 сек.
- Будущий ESP32 шлёт `POST /sensors/readings` с той же схемой `{sensor_id, timestamp, temperature_c}` — фронт не меняется.

### 3.4. Склад и себестоимость — `inventory.py`, `costing.py`
**Себестоимость партии** (прямые затраты, как в ТЗ):
```
batch_cost = Σ expense.amount where expense.batch_id = batch.id
           + доля семян: seed_amount_g × цена_грамма_семян_культуры      [решение]
           + доля субстрата/лотков: на 1 лоток                             [решение]
```
Общие расходы (`batch_id = NULL`: электричество, прочее) в MVP **не** распределяются, но показываются отдельной строкой «Операционные расходы» в P&L. Распределение — v2.

**Сбор урожая** (`POST /batches/{id}/harvest`):
1. создаём `Harvest`;
2. `cost_per_g = batch_cost / total_harvested_g` (пересчитывается, если сбор частичный и повторный);
3. пишем `InventoryMovement(harvest_in, +weight_g, +cost)`;
4. stage → `harvested`; автоматически создаём запись дневника типа `harvest`.

**Продажа** (заказ переходит в `confirmed`):
1. для каждой позиции `need_g = quantity × package_weight_g`;
2. проверяем остаток по культуре (`Σ movements.weight_g`) — если не хватает → `409 INSUFFICIENT_STOCK`;
3. списываем **FIFO по партиям**, `cogs = Σ (взятые граммы × cost_per_g партии)`;
4. пишем `InventoryMovement(sale_out, −g, −cost)` и `order_item.cogs_cents`.
Отмена заказа — обратные движения.

### 3.5. Финансовая аналитика — `analytics.py`
| Показатель | Формула |
|---|---|
| Выручка | `Σ quantity × unit_price` по заказам в статусах `confirmed..paid` |
| Себестоимость проданного (COGS) | `Σ order_item.cogs_cents` |
| Валовая прибыль | Выручка − COGS |
| Валовая маржа | Валовая прибыль / Выручка |
| Средняя цена | Выручка / Σ quantity |
| Потери | `Σ harvest.waste_g` + `spoilage_out`, в граммах и в $ по себестоимости |
| Остаток на складе | `Σ movements.weight_g` по культурам, г и упаковки |
| Стоимость непроданного урожая | `Σ movements.cost_cents` (по себестоимости) |
| Операционные расходы | `Σ expense` где `batch_id IS NULL` |
| Расходы будущих посадок | прямые затраты партий, ещё не собранных (WIP) |
| Операционный результат | Валовая прибыль − Операционные расходы |

Так соблюдается требование ТЗ: нельзя вычесть все $70 из $43 и назвать это прибылью — часть денег «сидит» в растущих посадках и на складе.

---

## 4. REST API (`/api/v1`)

Общее:
- Ошибки в едином формате:
  ```json
  { "error": { "code": "BATCH_NOT_FOUND", "message": "Посадка 42 не найдена", "details": {} } }
  ```
  Коды: `400 VALIDATION_ERROR`, `404 *_NOT_FOUND`, `409 INVALID_STAGE_TRANSITION / INSUFFICIENT_STOCK`, `422` переопределяется в тот же формат.
- Пагинация (`/climate/history`, `/journal`, `/business/orders`): `?limit=50&offset=0` → `{ "items": [...], "total": 123, "limit": 50, "offset": 0 }`.
- Фильтры: `?from=2026-12-01&to=2026-12-02`, `?status=`, `?batch_id=`, `?type=`.
- CORS разрешён для `http://localhost:5173`.
- Swagger на `/docs`; TypeScript-типы генерируются из OpenAPI (`openapi-typescript`) — один источник правды.

### Эндпоинты

**Растения** — `GET/POST /plants`, `GET/PUT/DELETE /plants/{id}`. DELETE запрещён (`409`), если есть посадки.

**Посадки**
| Метод | Путь | Примечание |
|---|---|---|
| GET | `/batches?stage=&plant_id=` | с вычисляемыми `age_days`, `days_to_harvest`, `progress`, `expected_yield_g` |
| GET | `/batches/{id}` | + `plant`, `harvests`, `cost` |
| POST | `/batches` | `{plant_id, sown_on, trays, seed_amount_g, tray_size_cm?, notes?}` → код и план-дата считаются на сервере |
| PUT | `/batches/{id}` | |
| PATCH | `/batches/{id}/status` | `{stage}`; валидация перехода |
| POST | `/batches/{id}/harvest` | `{harvested_on, weight_g, waste_g?, notes?}` |
| GET | `/batches/{id}/timeline` | события посадки: создание, смены стадий, наблюдения, полив, сбор, продажи — отсортированы по времени |

**Климат и датчики**
| Метод | Путь | Ответ / примечание |
|---|---|---|
| GET | `/climate/current` | `{sensor_id, timestamp, temperature_c, status}` |
| GET | `/climate/history?from=&to=&limit=` | точки + `min/max/avg` за период |
| GET | `/climate/status` | `{overall, by_plant: [{plant_id, status, range}], deciding_plant_id}` |
| GET | `/climate/thresholds` | пороги по культурам |
| GET | `/sensors` | список |
| PATCH | `/sensors/{id}` | **[добавлено]** смена `scenario`, `interval_minutes`, `is_active` — нужно для критерия «переключить сценарий» |
| POST | `/sensors/simulate` | `{sensor_id, scenario?}` → одна новая точка |
| POST | `/sensors/readings` | **[зарезервировано для ESP32]**, в MVP работает, но фронтом не используется |

**Дневник** — `GET /journal?batch_id=&type=&from=&to=&limit=&offset=`, `GET/PUT/DELETE /journal/{id}`, `POST /journal`.
Загрузка фото **[решение]**: `POST /uploads` (multipart) → файл в `backend/media/`, возвращает URL; запись хранит URL.

**Бизнес**
| Метод | Путь | Примечание |
|---|---|---|
| GET | `/business/summary?from=&to=` | все показатели из §3.5 |
| GET/POST | `/business/expenses` | + `PUT/DELETE /business/expenses/{id}` **[добавлено]** |
| GET | `/business/harvests` | |
| GET | `/business/inventory` | **[добавлено]** остатки по культурам |
| GET | `/business/products` | |
| GET/POST | `/business/orders` | |
| PATCH | `/business/orders/{id}/status` | **[добавлено]** подтверждение = списание со склада |
| GET | `/business/analytics?group_by=plant|week` | разрезы для графиков |

**Системные** — `GET /health`, `GET /dashboard` (агрегат для главной одним запросом: карточки, статус, 24 ч температуры, требуют внимания, ближайшие сборы, последние 5 записей дневника).
**Настройки** **[добавлено]** — `GET/PUT /settings`.

---

## 5. Frontend

### 5.1. Каркас
- Layout: левое меню (8 пунктов) · рабочая область · правая панель событий (последние алерты и записи; скрывается на узких экранах).
- Роутинг: `/`, `/plants`, `/plants/:id`, `/batches`, `/batches/:id`, `/climate`, `/journal`, `/business/*` (вкладки: производство, расходы, продажи, аналитика), `/settings`.
- Данные: **[решение]** TanStack Query поверх Axios — кэш, refetch, состояния загрузки/ошибок бесплатно. Климат — `refetchInterval: 30s`.
- Состояния каждого экрана: загрузка (скелетоны), пусто, ошибка (с кнопкой «повторить»).

### 5.2. Викторианская тема MUI
- Палитра: тёмно-зелёный (`#2F4F3A`), латунь/золото (`#B08D57`), слоновая кость (`#F5EFE0`) как фон, бордо (`#7A2E2E`) для «критично», охра для «внимание».
- Шрифты: заголовки — Playfair Display / Cormorant Garamond, текст — Lora или Source Serif; цифры — табличные.
- Карточки как «латунные таблички»: тонкая двойная рамка, мягкая тень, орнамент-разделитель (SVG).
- Термометр на экране «Климат» — SVG-компонент со шкалой °C/°F и цветной зоной нормы.
- Иллюстрации растений — ботанические гравюры из public domain (проверять лицензию каждой; ссылки из ТЗ — референсы, не ассеты).

### 5.3. Экраны → компоненты → API
| Экран | Ключевые компоненты | API |
|---|---|---|
| Dashboard | `StatCard×5`, `TemperatureChart24h`, `AttentionList`, `UpcomingHarvests`, `RecentJournal` | `/dashboard` |
| Каталог | `PlantCard`, `PlantDetail` | `/plants`, `/batches?plant_id=` |
| Посадка | `BatchHeader` (код, стадия, возраст, прогресс), `StageStepper`, `BatchActions` (наблюдение, полив, фото, сбор, завершить), `BatchTimeline` | `/batches/{id}`, `/timeline`, `/journal`, `/harvest` |
| Климат | `Thermometer`, `StatusBadge`, `MinMaxTiles`, `TemperatureChart` (с зонами порогов), `ReadingsTable`, `ScenarioSwitcher` | `/climate/*`, `/sensors` |
| Дневник | `JournalFilters`, `JournalEntryCard`, `JournalEntryDialog` | `/journal` |
| Бизнес | `ProductionTab`, `ExpensesTable+Form`, `OrdersTable+OrderDialog`, `AnalyticsTab` (KPI + столбцы по культурам) | `/business/*` |
| Настройки | формы по разделам | `/settings`, `/plants`, `/sensors` |

Роль «Посетитель» **[решение]**: в MVP — переключатель режима «только просмотр» в шапке (скрывает кнопки действий). Без авторизации, как разрешено ТЗ. Настоящая авторизация — v2.

---

## 6. Демо-данные (seed)

Фиксированная «сегодняшняя» дата демо — **2 декабря 2026**, все даты считаются от неё.

| Объект | Кол-во | Содержание |
|---|---|---|
| Plant | 3 | из ТЗ §7.1 |
| Batch | 5 | RAD-001 (01.12, прорастание), RAD-002 (25.11, рост), BRO-001 (28.11, рост), SUN-001 (27.11, рост), SUN-002 (20.11, собрано) |
| Sensor | 1 | TEMP-001, dummy, normal |
| SensorReading | 48 | 24 ч × 2, сценарий normal с одним «эпизодом» внимания ночью |
| Observation | 10 | посевы, полив, первые всходы RAD-001, одна «проблема» (перегрев) |
| Expense | 8 | из ТЗ §7.4, $70; семена привязаны к культурам, часть субстрата/лотков — к партиям |
| Harvest | 3 | **см. вопрос №2** |
| Product | 3 | по упаковке на культуру, $5 / $6 / $7 |
| Order | 4 | на 7 упаковок / $43 из ТЗ §7.5 |

Seed проверяется тестом: после загрузки `/business/summary` и `/dashboard` возвращают ожидаемые числа.

---

## 7. Структура репозитория

Берём структуру из ТЗ §9, с дополнениями:

```
victoria/
├── frontend/                 # Vite + React + TS
│   └── src/{components/{layout,cards,charts,common},pages/*,services,hooks,types,utils,theme,assets}
├── backend/
│   ├── app/{api,models,schemas,services,simulator,database,seed,core}/  # core: config, errors, clock
│   ├── alembic/
│   ├── tests/{unit,api}/
│   └── pyproject.toml        # зависимости + ruff + pytest
├── docs/{TECH_PLAN.md,requirements.md,api.md,data-model.md}
├── Makefile                  # make dev / seed / test / lint
├── docker-compose.yml        # опционально: backend + frontend одной командой
└── README.md
```

Инструменты качества: `ruff` (backend; `mypy` — добавим позже), `oxlint` + `tsc` (frontend), GitHub Actions: lint + тесты на каждый push.

---

## 8. План работ

Отличие от ТЗ: Спринт 1 заканчивается **вертикальным срезом**, как советует сам автор ТЗ, — это проверка архитектуры до вложений в дизайн.

### Спринт 1 — Фундамент + вертикальный срез
1. Монорепо, Vite + TS, FastAPI, SQLite, Alembic, Makefile, CI.
2. Модели `Plant`, `Batch`, `Sensor`, `SensorReading`, `Observation`; seed для них.
3. `services/climate.py` + `simulator/` (normal-сценарий) + юнит-тесты статусов.
4. API: `/health`, `/plants`, `/batches` (GET/POST), `/climate/current`, `/climate/status`, `/journal` (GET/POST).
5. Единый формат ошибок; генерация TS-типов из OpenAPI.
6. Минимальный UI без стилей: форма посадки → карточка посадки с температурой и статусом → кнопка «Добавить наблюдение».

**Готово, когда:** сценарий «создать посадку → температура → статус → наблюдение» проходит в браузере и закрыт API-тестом.

### Спринт 2 — Оранжерея
- Викторианская тема MUI, layout с меню и панелью событий.
- Dashboard (`/dashboard`), каталог растений, список и карточка посадки, `StageStepper`, переходы стадий, `/timeline`.
- Возраст, прогресс, прогноз сбора.

**Готово, когда:** можно вести посадку от посева до «Готово к сбору».

### Спринт 3 — Климат
- Сценарии warning/critical, фоновая генерация, `PATCH /sensors/{id}`, `/sensors/simulate`.
- Экран «Климат»: термометр, min/max, график 24 ч с зонами порогов, история с пагинацией, переключатель сценария.
- Алерты: баннер на Dashboard, пункт в панели событий, «Растения, требующие внимания».
- Переключатель °C/°F.

**Готово, когда:** переключение в `critical` за ≤ 1 шаг даёт красный статус на всех экранах.

### Спринт 4 — Дневник и бизнес
- Дневник: все типы, фильтры, фото (`/uploads`), авто-записи при сборе.
- `Harvest`, `Product`, `InventoryMovement`, `Expense`, `Order`, `OrderItem`.
- Сбор урожая → склад; заказ → FIFO-списание и COGS.
- Экран «Бизнес»: 4 вкладки, P&L по §3.5.

**Готово, когда:** полный цикл «семечко → продажа» проходит, числа совпадают с ручным расчётом из теста.

### Спринт 5 — Завершение MVP
- Настройки, режим «Посетитель».
- Тесты: покрытие `services/` ≥ 90 %, API-тесты на все эндпоинты, Vitest на ключевые компоненты, один e2e-тест (Playwright) по демо-сценарию «Первый урожай леди Элеоноры».
- Адаптивность (≥ 1024 px полноценно, планшет — без правой панели).
- README: запуск одной командой, скриншоты, описание демо-сценария; `docs/api.md`, `docs/data-model.md`.

---

## 9. Тестирование

| Уровень | Что | Инструмент |
|---|---|---|
| Unit (backend) | климат-статус на границах (ровно `min`, `min+m`, `cl`), возраст, прогноз, FIFO, COGS, аналитика, генератор (детерминированность, плавность: \|Δt\| < 0.6° в normal) | pytest, `freezegun`/инжект часов |
| API | каждый эндпоинт: успех, 404, 409, валидация, пагинация | pytest + `httpx.AsyncClient`, отдельная in-memory SQLite |
| Frontend | форматирование °C/°F и $, `StatusBadge`, формы | Vitest + Testing Library |
| E2E | демо-сценарий целиком | Playwright |

---

## 10. Соответствие критериям готовности ТЗ (§11)

| Критерий | Где реализуется |
|---|---|
| Увидеть состояние оранжереи | `/dashboard`, Спринт 2 |
| Посмотреть 3 культуры | `/plants`, Спринт 2 |
| Создать посадку | `POST /batches`, Спринт 1 |
| Изменить стадию | `PATCH /batches/{id}/status`, Спринт 2 |
| Возраст и прогноз сбора | `services/batches.py`, Спринт 2 |
| График температуры | `/climate/history`, Спринт 3 |
| Переключить сценарий датчика | `PATCH /sensors/{id}`, Спринт 3 |
| Предупреждение о критической температуре | `/climate/status` + баннер, Спринт 3 |
| Запись в дневник | `POST /journal`, Спринт 1 |
| Зафиксировать урожай | `POST /batches/{id}/harvest`, Спринт 4 |
| Добавить расходы | `POST /business/expenses`, Спринт 4 |
| Создать заказ и продажу | `POST /business/orders` + статус, Спринт 4 |
| Финансовые показатели | `/business/summary`, Спринт 4 |

---

## 11. Задел на v2 (не делаем, но не мешаем)

- **ESP32 / влажность:** `POST /sensors/readings` уже есть; добавить `humidity` = новая колонка/тип датчика, `SensorSource` для MQTT/HTTP.
- **AI-советница:** отдельный сервис `services/advisor.py` с тем же входом, что и у дневника (фото + история посадки); экран-заглушка не нужна.
- **Распределение общих расходов** по партиям (по лотко-дням).
- **Магазин:** `Product` и `Order` уже отделены от выращивания.
- **PostgreSQL:** благодаря SQLAlchemy + Alembic — смена `DATABASE_URL`.

---

## 12. Вопросы к ТЗ — решены

> ✅ Все предложенные ниже решения согласованы (2 декабря 2026) и применяются в реализации.

1. **Зоны климата.** Нужна ли зона «Внимание» *за* пределами нормы (до критики), или любой выход за норму — сразу «Критично»? И чему равен отступ «приближения к границе» (предлагаю 1 °C)?
2. **Урожай против продаж.** Продано 7 упаковок, при этом в демо собрана только одна посадка (SUN-002, 250 г), а записей урожая — 3. Нужен вес упаковки (предлагаю 50 г) и решение, какие ещё партии считаются собранными в демо, иначе продать брокколи и редис нечего. Предлагаю добавить 2 уже завершённые ноябрьские посадки (RAD-000, BRO-000) — тогда 3 сбора сойдутся.
3. **«Ожидаемый урожай 850 г» на главной.** Из демо-данных получается 760 г (4 активные посадки) или 1010 г (все 5). Значение будет рассчитываться — подтвердите, что считаем только активные.
4. **Привязка расходов к посадкам.** В демо-бюджете расходы указаны по категориям, а себестоимость по ТЗ должна считаться по партии. Распределяем семена по граммам высева, субстрат и лотки — поровну на лоток. Ок?
5. **4 заказа на 3 продукта** — состав заказов придумываем сами (например, один заказ на две культуры)?
6. **Стадия «Готово к сбору»** — ставится вручную или автоматически по дате? (Предложено: вручную + подсказка.)
7. **Фото** — достаточно локального хранения файлов на сервере в MVP?
8. **Один датчик на несколько культур** — это одно помещение, верно? Тогда общий статус по самой строгой культуре, как в ТЗ.
