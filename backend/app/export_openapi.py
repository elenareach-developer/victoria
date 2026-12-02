"""Печатает OpenAPI-схему: python -m app.export_openapi > ../frontend/openapi.json"""

import json

from app.main import app

if __name__ == "__main__":
    print(json.dumps(app.openapi(), ensure_ascii=False, indent=2))
