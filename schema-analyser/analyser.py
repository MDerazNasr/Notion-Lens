from __future__ import annotations

import json
import sys
from typing import Any

from schema_models import CellEditorConfig, CellEditorConfigList


EDITOR_MAP = {
    "title": ("TextEditor", False),
    "rich_text": ("TextEditor", False),
    "number": ("NumberEditor", False),
    "select": ("SelectEditor", False),
    "multi_select": ("MultiSelectEditor", False),
    "status": ("StatusEditor", False),
    "date": ("DateEditor", False),
    "checkbox": ("CheckboxEditor", False),
    "people": ("PersonEditor", True),
    "formula": ("ReadOnlyEditor", True),
    "rollup": ("ReadOnlyEditor", True),
    "relation": ("ReadOnlyEditor", True),
}


def build_editor_configs(schema: list[dict[str, Any]]) -> list[CellEditorConfig]:
    configs: list[CellEditorConfig] = []

    for property_schema in schema:
        property_type = property_schema["type"]
        editor_name, read_only = EDITOR_MAP.get(property_type, ("ReadOnlyEditor", True))
        config = {
            "propertyId": property_schema["id"],
            "name": property_schema["name"],
            "propertyType": property_type,
            "editor": editor_name,
            "readOnly": read_only,
        }

        if "options" in property_schema:
            config["options"] = property_schema["options"]

        if "groups" in property_schema:
            config["groups"] = property_schema["groups"]

        configs.append(CellEditorConfig.model_validate(config))

    return configs


def main() -> int:
    raw_input = sys.stdin.read().strip()

    if not raw_input:
        raise ValueError("Expected schema JSON on stdin.")

    schema = json.loads(raw_input)

    if not isinstance(schema, list):
        raise ValueError("Expected schema JSON to be a list.")

    output = CellEditorConfigList(
        configs=build_editor_configs(schema),
    )
    json.dump(output.model_dump(mode="json", exclude_none=True), sys.stdout)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        sys.stderr.write(f"{error}\n")
        raise SystemExit(1)
