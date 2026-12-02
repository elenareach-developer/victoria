from fastapi import APIRouter

from app.api.climate import status_read
from app.api.deps import DB, ClockDep
from app.core.config import get_settings
from app.schemas.climate import ReadingRead
from app.schemas.dashboard import (
    AttentionItemRead,
    DashboardCards,
    DashboardRead,
    UpcomingHarvest,
)
from app.schemas.journal import JournalRead
from app.services.greenhouse import dashboard as build_dashboard

router = APIRouter(tags=["system"])


@router.get("/dashboard", response_model=DashboardRead)
def dashboard(db: DB, clock: ClockDep) -> DashboardRead:
    """Всё для главного экрана одним запросом. Все числа считаются из данных."""
    data = build_dashboard(db, clock.now(), clock.today())
    settings = get_settings()
    snap = data.climate
    return DashboardRead(
        greenhouse_name=settings.greenhouse_name,
        owner_name=settings.owner_name,
        now=clock.now(),
        today=clock.today(),
        cards=DashboardCards(
            plants_count=data.plants_count,
            active_batches=len(data.active),
            temperature_c=snap.reading.temperature_c if snap else None,
            climate_status=snap.climate.overall if snap else None,
            expected_yield_g=sum(b.metrics.expected_yield_g for b in data.active),
            revenue_cents=None,
        ),
        climate=status_read(snap) if snap else None,
        temperature_24h=[ReadingRead.model_validate(r) for r in data.temperature_24h],
        attention=[AttentionItemRead(**a.__dict__) for a in data.attention],
        upcoming_harvests=[
            UpcomingHarvest(
                batch_id=b.batch.id,
                code=b.batch.code,
                plant_name=b.batch.plant.name,
                stage=b.batch.stage,
                planned_harvest_on=b.batch.planned_harvest_on,
                days_to_harvest=b.metrics.days_to_harvest,
                expected_yield_g=b.metrics.expected_yield_g,
                progress=b.metrics.progress,
            )
            for b in data.upcoming
        ],
        recent_journal=[JournalRead.model_validate(o) for o in data.recent_journal],
    )
