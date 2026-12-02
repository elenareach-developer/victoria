# Winter Garden — команды разработки
PY := backend/.venv/bin

.PHONY: install db seed dev-backend dev-frontend test lint types

install:            ## Установить зависимости backend и frontend
	python3 -m venv backend/.venv
	$(PY)/pip install -e 'backend[dev]'
	cd frontend && npm ci

db:                 ## Применить миграции
	cd backend && .venv/bin/alembic upgrade head

seed: db            ## Загрузить демо-данные (перезаписывает БД)
	cd backend && .venv/bin/python -m app.seed --reset

dev-backend:        ## FastAPI на http://localhost:8000 (Swagger: /docs)
	cd backend && .venv/bin/uvicorn app.main:app --reload --port 8000

dev-frontend:       ## Vite на http://localhost:5173
	cd frontend && npm run dev

test:               ## Все тесты
	cd backend && .venv/bin/pytest -q
	cd frontend && npm test

lint:               ## Линтеры и проверка типов
	cd backend && .venv/bin/ruff check . && .venv/bin/ruff format --check .
	cd frontend && npm run lint && npm run typecheck

types:              ## Перегенерировать TS-типы из OpenAPI backend
	cd backend && .venv/bin/python -m app.export_openapi > ../frontend/openapi.json
	cd frontend && npm run types
