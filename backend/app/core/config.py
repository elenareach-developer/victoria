from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Настройки приложения. Переопределяются переменными окружения с префиксом WG_."""

    model_config = SettingsConfigDict(env_prefix="WG_", env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./winter_garden.db"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    # Часовой пояс оранжереи: от него зависит «сегодня» и суточный цикл датчика.
    timezone: str = "America/New_York"
    # Если в истории показаний разрыв больше этого окна, догоняем только его.
    sensor_catch_up_hours: int = 24
    # До экрана «Настройки» (Спринт 5) — значения по умолчанию из конфигурации.
    greenhouse_name: str = "Зимний сад леди Элеоноры"
    owner_name: str = "леди Элеонора"


@lru_cache
def get_settings() -> Settings:
    return Settings()
