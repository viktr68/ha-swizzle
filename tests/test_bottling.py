"""The sums of a batch (bottling.py, SPEC §7d). frontend/test/batch.test.ts holds the panel to the same numbers."""

from __future__ import annotations

from datetime import date
import json
from pathlib import Path
from typing import Any

import pytest

from custom_components.swizzle import bottling, catalog
from custom_components.swizzle.storage import empty_data

EXPECTED = json.loads((Path(__file__).parent / "fixtures/batches.json").read_text())


def _sums(version: dict[str, Any]) -> dict[str, Any] | None:
    data = empty_data()
    if not bottling.can(data, version):
        return None
    hand = bottling.for_the_day(data, version)
    put = bottling.goes_in(data, version, hand)
    one = bottling.of_one(version, put)
    water = {served: bottling.water(version, served) for served in bottling.SERVED}
    abv = bottling.percent(data, version, put, water["straight"])
    return {
        "hand": hand,
        "where": [bottling.where(data, line) for line in version["lines"]],
        "one": round(one, 4),
        "water": water,
        "drinks": {served: bottling.drinks_in(700, one * (1 + part)) for served, part in water.items()},
        "percent": None if abv is None else round(abv, 4),
        "freezer": bottling.in_the_freezer(abv),
    }


def test_every_built_in_recipe() -> None:
    found = {one: _sums(version) for one, version in catalog.VERSIONS.items()}
    assert {one: sums for one, sums in found.items() if sums} == EXPECTED


def test_a_negroni_by_the_bottle() -> None:
    """Worked out by hand: three times 30 ml, at 40, 24 and 16 %; 665 ml of a 700 ml bottle is filled."""
    data, version = empty_data(), catalog.VERSIONS["negroni.classic"]
    put = bottling.goes_in(data, version)
    assert put == [0, 1, 2] and bottling.of_one(version, put) == 90
    assert [bottling.water(version, served) for served in bottling.SERVED] == [0.2, 0.05, 0]
    # 665 / 108, / 94.5 and / 90
    assert [bottling.drinks_in(700, 90 * (1 + part)) for part in (0.2, 0.05, 0)] == [6, 7, 7]
    assert bottling.percent(data, version, put, 0.05) == pytest.approx((40 + 24 + 16) / 3 / 1.05)
    assert bottling.keeps(data, version, put) == 60  # as long as an open vermouth


def test_the_water_in_what_is_poured_cold() -> None:
    """Built as if stirred; what gets more from its method keeps that; and without ice there is none."""
    water = lambda method, ice="cubes": bottling.water({"method": method, "ice": ice}, "straight")  # noqa: E731
    assert [water(one) for one in ("build", "muddle", "stir", "throw", "shake", "swizzle")] == [0.2, 0.2, 0.2, 0.2, 0.25, 0.35]
    assert water("build", "none") == 0


def test_what_waits() -> None:
    data = empty_data()
    sour = catalog.VERSIONS["whiskey_sour.classic"]
    named = {line["ingredient_id"]: bottling.where(data, line) for line in sour["lines"]}
    assert named["bourbon"] == named["simple_syrup"] == "in" and named["lemon_juice"] == "may"
    juice = [line["ingredient_id"] for line in sour["lines"]].index("lemon_juice")
    assert juice in bottling.goes_in(data, sour, [juice]) and juice not in bottling.goes_in(data, sour)
    assert bottling.keeps(data, sour, bottling.goes_in(data, sour, [juice])) == 0

    def line(ingredient_id: str, **more: Any) -> str:
        return bottling.where(data, {**catalog.LINE_DEFAULTS, "ingredient_id": ingredient_id, "amount": 30, **more})

    assert [line(one) for one in ("egg_white", "cream", "milk", "tonic_water", "prosecco", "lager", "hot_water")] == ["waits"] * 7
    assert [line(one) for one in ("white_wine", "sweet_vermouth", "aromatic_bitters", "water")] == ["in"] * 4
    assert [line("absinthe", unit="rinse"), line("dark_rum", how="float"), line("gin", unit="top_up")] == ["waits"] * 3
    assert line("sugar_cube", unit="piece", how="muddle") == "waits" and line("gin", optional=True) == "may"


def test_which_drinks_have_no_batch() -> None:
    data = empty_data()
    # Fizz alone, heated, blended, in layers; then mostly fizz, pressed in the glass, and hot.
    for one in ("gin_and_tonic", "mulled_wine", "pina_colada", "b_52", "moscow_mule", "michelada", "mojito", "mint_julep", "caipirinha", "irish_coffee", "hot_toddy"):
        assert not bottling.can(data, catalog.VERSIONS[f"{one}.classic"]), one


def test_a_jug_for_the_same_day() -> None:
    """A Bloody Mary is only worth mixing ahead with the juice in it, so it begins with that."""
    data, mary = empty_data(), catalog.VERSIONS["bloody_mary.classic"]
    assert bottling.can(data, mary) and not bottling.can_keep(data, mary)
    hand = bottling.for_the_day(data, mary)
    put = bottling.goes_in(data, mary, hand)
    assert put == list(range(len(mary["lines"])))  # salt and pepper too
    assert bottling.of_one(mary, put) == 45 + 90 + 15 + 2 + 2
    assert bottling.keeps(data, mary, put) == 0
    # One that keeps begins without what is fresh, and a pinch of salt doesn't go off.
    assert bottling.for_the_day(data, catalog.VERSIONS["whiskey_sour.classic"]) == []
    salt = next(n for n, line in enumerate(mary["lines"]) if line["ingredient_id"] == "celery_salt")
    assert bottling.keeps(data, mary, [0, salt]) is None
    # Without the juice there is only the vodka.
    alone = {**mary, "lines": [line for line in mary["lines"] if line["ingredient_id"] in ("vodka", "celery_salt")]}
    assert not bottling.can(data, alone)


def test_a_bowl_is_so_many_drinks() -> None:
    version = {**catalog.VERSIONS["negroni.classic"], "serves": 3}
    assert bottling.of_one(version, [0, 1, 2]) == 30
    batch = {**version, "put": [0, 1], "served": "ice"}
    waits = bottling.to_add(batch)
    assert [line["amount"] for line in waits["lines"]] == [10] and waits["garnish"][0]["amount"] == pytest.approx(0.5 / 3)


@pytest.mark.parametrize(("abv", "says"), [(35, "liquid"), (34.9, "icy"), (25, "icy"), (24.9, "fridge"), (None, None)])
def test_whether_it_freezes(abv: float | None, says: str | None) -> None:
    assert bottling.in_the_freezer(abv) == says


def test_an_unknown_strength_is_said() -> None:
    data = empty_data()
    data["ingredients"]["x"] = {"id": "x", "name": "Home-made", "parent_id": None, "kind": "liqueur", "abv": None}
    lines = [{**catalog.LINE_DEFAULTS, "ingredient_id": one, "amount": 30} for one in ("gin", "x")]
    assert bottling.percent(data, {**catalog.VERSION_DEFAULTS, "lines": lines}, [0, 1], 0) is None


def test_until_when_it_keeps() -> None:
    data, version = empty_data(), catalog.VERSIONS["negroni.classic"]
    batch = {**version, "put": [0, 1, 2], "made_on": "2026-12-01"}
    said = [bottling.freshness(data, batch, date(2026, 12, day))["state"] for day in (1, 31)]
    assert said == [None, None]
    said = [bottling.freshness(data, batch, day)["state"] for day in (date(2027, 1, 15), date(2027, 1, 16), date(2027, 1, 30))]
    assert said == [None, "close", "close"]
    assert bottling.freshness(data, batch, date(2027, 1, 31)) == {"until": "2027-01-30", "state": "past"}
    assert bottling.freshness(data, {**batch, "put": [0, 1]}, date(2027, 1, 1)) == {"until": None, "state": None}
