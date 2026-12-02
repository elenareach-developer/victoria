"""Единый формат ошибок API:

{"error": {"code": "BATCH_NOT_FOUND", "message": "...", "details": {...}}}
"""

import re
from typing import Any

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


class AppError(Exception):
    status_code = 400
    code = "BAD_REQUEST"

    def __init__(
        self,
        message: str,
        *,
        code: str | None = None,
        status_code: int | None = None,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        if code:
            self.code = code
        if status_code:
            self.status_code = status_code
        self.details = details or {}


class NotFoundError(AppError):
    status_code = 404

    def __init__(self, entity: str, entity_id: Any) -> None:
        # "JournalEntry" -> "JOURNAL_ENTRY_NOT_FOUND"
        slug = re.sub(r"(?<!^)(?=[A-Z])", "_", entity).upper()
        super().__init__(
            f"{entity} {entity_id} не найден(а)",
            code=f"{slug}_NOT_FOUND",
            details={"id": entity_id},
        )


class ConflictError(AppError):
    status_code = 409
    code = "CONFLICT"


def _body(code: str, message: str, details: Any = None) -> dict[str, Any]:
    return {"error": {"code": code, "message": message, "details": details or {}}}


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def app_error(_: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(_body(exc.code, exc.message, exc.details), exc.status_code)

    @app.exception_handler(RequestValidationError)
    async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        errors = [
            {"field": ".".join(str(p) for p in e["loc"][1:]), "message": e["msg"]}
            for e in exc.errors()
        ]
        return JSONResponse(
            _body(
                "VALIDATION_ERROR",
                "Некорректные данные запроса",
                {"errors": jsonable_encoder(errors)},
            ),
            422,
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        code = "NOT_FOUND" if exc.status_code == 404 else f"HTTP_{exc.status_code}"
        return JSONResponse(_body(code, str(exc.detail)), exc.status_code)
