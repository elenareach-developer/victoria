from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import batches, climate, dashboard, health, journal, plants
from app.core.config import get_settings
from app.core.errors import register_error_handlers
from app.schemas.common import ErrorResponse

API_PREFIX = "/api/v1"


def create_app() -> FastAPI:
    app = FastAPI(
        title="Winter Garden API",
        description="«Зимний сад» — цифровая оранжерея микрозелени",
        version="0.1.0",
        responses={
            404: {"model": ErrorResponse},
            409: {"model": ErrorResponse},
            422: {"model": ErrorResponse},
        },
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=get_settings().cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(app)
    for module in (health, dashboard, plants, batches, climate, journal):
        app.include_router(module.router, prefix=API_PREFIX)
    return app


app = create_app()
