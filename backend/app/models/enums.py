from enum import StrEnum


class BatchStage(StrEnum):
    PREPARING = "preparing"
    SOWN = "sown"
    GERMINATING = "germinating"
    GROWING = "growing"
    READY = "ready"
    HARVESTED = "harvested"
    COMPLETED = "completed"


INACTIVE_STAGES = frozenset({BatchStage.HARVESTED, BatchStage.COMPLETED})


class EntryType(StrEnum):
    SOWING = "sowing"
    WATERING = "watering"
    MEASUREMENT = "measurement"
    OBSERVATION = "observation"
    PROBLEM = "problem"
    PHOTO = "photo"
    HARVEST = "harvest"
    FINANCE = "finance"


class SensorScenario(StrEnum):
    NORMAL = "normal"
    WARNING = "warning"
    CRITICAL = "critical"


class SensorSourceType(StrEnum):
    DUMMY = "dummy"
    ESP32 = "esp32"
