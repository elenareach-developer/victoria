"""Загрузка демо-данных: python -m app.seed [--reset]"""

import argparse

from app.core.clock import Clock
from app.database.session import SessionLocal
from app.seed.loader import is_seeded, reset, seed


def main() -> None:
    parser = argparse.ArgumentParser(description="Загрузить демо-данные «Зимнего сада»")
    parser.add_argument(
        "--reset", action="store_true", help="удалить все данные и загрузить заново"
    )
    args = parser.parse_args()

    with SessionLocal() as db:
        if args.reset:
            reset(db)
        elif is_seeded(db):
            print("Данные уже загружены. Используйте --reset, чтобы перезаписать.")
            return
        seed(db, Clock())
    print(
        "Демо-данные загружены: 3 культуры, 7 посадок, датчик TEMP-001, 48 измерений, 10 записей."
    )


if __name__ == "__main__":
    main()
