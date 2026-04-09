from __future__ import annotations

import json
import subprocess
import sys
import unittest
from pathlib import Path

from analyser import build_editor_configs


FIXTURE_SCHEMA = [
    {
        "id": "title",
        "name": "Name",
        "type": "title",
        "description": None,
    },
    {
        "id": "status",
        "name": "Status",
        "type": "status",
        "description": None,
        "options": [
            {"id": "done", "name": "Done", "color": "green", "description": None}
        ],
        "groups": [
            {
                "id": "complete",
                "name": "Complete",
                "color": "green",
                "optionIds": ["done"],
            }
        ],
    },
    {
        "id": "formula",
        "name": "Health",
        "type": "formula",
        "description": None,
    },
]


class AnalyserTests(unittest.TestCase):
    def test_build_editor_configs_maps_supported_types(self) -> None:
        configs = build_editor_configs(FIXTURE_SCHEMA)

        self.assertEqual(configs[0].editor, "TextEditor")
        self.assertFalse(configs[0].readOnly)
        self.assertEqual(configs[1].editor, "StatusEditor")
        self.assertEqual(configs[1].options[0].name, "Done")
        self.assertEqual(configs[1].groups[0].optionIds, ["done"])
        self.assertEqual(configs[2].editor, "ReadOnlyEditor")
        self.assertTrue(configs[2].readOnly)

    def test_script_reads_stdin_and_writes_json(self) -> None:
        script_path = Path(__file__).with_name("analyser.py")
        completed = subprocess.run(
            [sys.executable, str(script_path)],
            input=json.dumps(FIXTURE_SCHEMA),
            text=True,
            capture_output=True,
            check=True,
        )

        payload = json.loads(completed.stdout)

        self.assertEqual(payload["configs"][0]["editor"], "TextEditor")
        self.assertEqual(payload["configs"][1]["editor"], "StatusEditor")
        self.assertEqual(payload["configs"][2]["editor"], "ReadOnlyEditor")

    def test_script_rejects_non_list_input(self) -> None:
        script_path = Path(__file__).with_name("analyser.py")
        completed = subprocess.run(
            [sys.executable, str(script_path)],
            input=json.dumps({"type": "title"}),
            text=True,
            capture_output=True,
        )

        self.assertNotEqual(completed.returncode, 0)
        self.assertIn("Expected schema JSON to be a list.", completed.stderr)


if __name__ == "__main__":
    unittest.main()
