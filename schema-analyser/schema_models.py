from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict


class EditorOption(BaseModel):
    id: str
    name: str
    color: str
    description: str | None = None


class EditorGroup(BaseModel):
    id: str
    name: str
    color: str
    optionIds: list[str]


class CellEditorConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")

    propertyId: str
    name: str
    propertyType: str
    editor: Literal[
        "TextEditor",
        "NumberEditor",
        "SelectEditor",
        "MultiSelectEditor",
        "StatusEditor",
        "DateEditor",
        "CheckboxEditor",
        "PersonEditor",
        "ReadOnlyEditor",
    ]
    readOnly: bool
    options: list[EditorOption] | None = None
    groups: list[EditorGroup] | None = None


class CellEditorConfigList(BaseModel):
    model_config = ConfigDict(extra="forbid")

    configs: list[CellEditorConfig]
