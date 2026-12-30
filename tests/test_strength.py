"""How strong a drink is (strength.py). frontend/test/recipes.test.ts holds the panel to the same numbers."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from custom_components.swizzle import catalog, strength
from custom_components.swizzle.storage import empty_data

EXPECTED = json.loads((Path(__file__).parent / "fixtures/strengths.json").read_text())


def test_every_built_in_recipe() -> None:
    data = empty_data()
    assert {one: round(strength.of_drink(data, version), 4) for one, version in catalog.VERSIONS.items()} == pytest.approx(EXPECTED)


def test_a_non_alcoholic_drink_has_none() -> None:
    data = empty_data()
    for version in catalog.VERSIONS.values():
        without = "non_alcoholic" in catalog.DRINKS[version["drink_id"]]["families"]
        assert strength.has_alcohol(data, version) is not without, version["id"]
