import json
from pathlib import Path

import pytest

from export import export_ids

ROOT = Path(__file__).resolve().parents[2]
DECISION = ROOT / "skills/clarify-by-example/examples/export.json"
decision = json.loads(DECISION.read_text(encoding="utf-8"))
cases = decision.get("cases") if isinstance(decision, dict) else None
if not isinstance(cases, list) or len(cases) < 2:
    pytest.fail(
        f"{DECISION.relative_to(ROOT).as_posix()} must contain a cases list "
        "with at least 2 entries.",
        pytrace=False,
    )


@pytest.mark.parametrize("case", cases, ids=[case["name"] for case in cases])
def test_export(case):
    assert export_ids(**case["input"]) == case["expected"]
