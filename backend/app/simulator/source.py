from datetime import datetime
from typing import Protocol


class SensorSource(Protocol):
    """Общий интерфейс источника показаний: виртуального датчика и будущего ESP32.

    Формат измерения у них одинаковый ({sensor_id, timestamp, temperature_c}),
    поэтому замена источника не затрагивает API и интерфейс.
    """

    def read(self, at: datetime) -> float: ...
