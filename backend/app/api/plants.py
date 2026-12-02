from fastapi import APIRouter, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.deps import DB
from app.core.errors import ConflictError, NotFoundError
from app.models import Batch, Plant
from app.schemas.plant import PlantCreate, PlantRead, PlantUpdate

router = APIRouter(prefix="/plants", tags=["plants"])


def _get(db: DB, plant_id: int) -> Plant:
    plant = db.get(Plant, plant_id)
    if plant is None:
        raise NotFoundError("Plant", plant_id)
    return plant


def _commit(db: DB) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(
            "Культура с таким префиксом кода уже есть", code="PLANT_PREFIX_TAKEN"
        ) from exc


@router.get("", response_model=list[PlantRead])
def list_plants(db: DB) -> list[Plant]:
    return list(db.scalars(select(Plant).order_by(Plant.id)))


@router.get("/{plant_id}", response_model=PlantRead)
def get_plant(plant_id: int, db: DB) -> Plant:
    return _get(db, plant_id)


@router.post("", response_model=PlantRead, status_code=status.HTTP_201_CREATED)
def create_plant(payload: PlantCreate, db: DB) -> Plant:
    plant = Plant(**payload.model_dump())
    db.add(plant)
    _commit(db)
    return plant


@router.put("/{plant_id}", response_model=PlantRead)
def update_plant(plant_id: int, payload: PlantUpdate, db: DB) -> Plant:
    plant = _get(db, plant_id)
    for key, value in payload.model_dump().items():
        setattr(plant, key, value)
    _commit(db)
    return plant


@router.delete("/{plant_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_plant(plant_id: int, db: DB) -> None:
    plant = _get(db, plant_id)
    if db.scalar(select(Batch.id).where(Batch.plant_id == plant_id).limit(1)) is not None:
        raise ConflictError(
            "Нельзя удалить культуру, у которой есть посадки", code="PLANT_HAS_BATCHES"
        )
    db.delete(plant)
    db.commit()
