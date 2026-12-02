from collections.abc import Iterator
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401
from app.core.clock import FixedClock, get_clock
from app.database.base import Base
from app.database.session import get_db, make_engine
from app.main import create_app
from app.seed.loader import seed

# «Сегодня» демо-сценария: 2 декабря 2026, 15:00 по Нью-Йорку.
DEMO_NOW = datetime(2026, 12, 2, 15, 0, tzinfo=ZoneInfo("America/New_York"))


@pytest.fixture
def clock() -> FixedClock:
    return FixedClock(DEMO_NOW, "America/New_York")


@pytest.fixture
def db() -> Iterator[Session]:
    engine = make_engine("sqlite://", poolclass=StaticPool)
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture
def seeded_db(db: Session, clock: FixedClock) -> Session:
    seed(db, clock)
    return db


@pytest.fixture
def client(seeded_db: Session, clock: FixedClock) -> Iterator[TestClient]:
    application = create_app()
    application.dependency_overrides[get_db] = lambda: seeded_db
    application.dependency_overrides[get_clock] = lambda: clock
    with TestClient(application) as c:
        yield c
