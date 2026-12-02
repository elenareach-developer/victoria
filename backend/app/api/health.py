from fastapi import APIRouter
from sqlalchemy import text

from app.api.deps import DB, ClockDep

router = APIRouter(tags=["system"])


@router.get("/health")
def health(db: DB, clock: ClockDep) -> dict:
    db.execute(text("SELECT 1"))
    return {"status": "ok", "time": clock.now(), "today": clock.today()}
