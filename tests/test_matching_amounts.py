"""What can be made where the amount is kept track of (SPEC §5, Amounts)."""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.swizzle import bars, catalog, matching
from custom_components.swizzle.matching import FETCH, READY, SHORT
from custom_components.swizzle.storage import empty_data


@pytest.fixture
def data() -> dict[str, Any]:
    data = empty_data()
    bars.ensure_start(data, "en")
    return data


@pytest.fixture
def home(data) -> str:
    return next(iter(data["bars"]))


def _add(data, bar_id, ingredient_id, left=None, **values) -> str:
    if left is not None:
        values |= {"size_ml": 700, "remaining_ml": left}
    return bars.add_item(data, {"bar_id": bar_id, "ingredient_id": ingredient_id, **values}, "u1")["id"]


def _negroni(data, bar_id) -> dict[str, Any]:
    """30 ml each of gin, Campari and sweet vermouth."""
    return matching.match(matching.Stock(data), catalog.VERSIONS["negroni.classic"], bar_id)


def _version(*lines: tuple[str, float | None, str]) -> dict[str, Any]:
    some = [{**catalog.LINE_DEFAULTS, "ingredient_id": i, "amount": a, "unit": u} for i, a, u in lines]
    return {**catalog.VERSION_DEFAULTS, "method": "build", "lines": some}


def test_enough_not_enough_and_nobody_knows(data, home) -> None:
    _add(data, home, "campari")
    _add(data, home, "sweet_vermouth", 30)
    gin = _add(data, home, "gin", 29)
    found = _negroni(data, home)
    assert (found["state"], found["buy"]) == (SHORT, ["gin"])
    assert found["lines"][0] == {"how": "not_enough", "item_id": gin, "left": 29, "buy": "gin"}
    assert found["lines"][1:] == [None, None]
    data["items"][gin]["remaining_ml"] = 30
    assert _negroni(data, home)["state"] == READY
    data["items"][gin]["remaining_ml"] = 5
    data["items"][gin]["spares"] = 1  # the next bottle is full
    assert _negroni(data, home)["state"] == READY


def test_another_bottle_that_has_enough_is_used(data, home) -> None:
    for one in ("campari", "sweet_vermouth"):
        _add(data, home, one)
    little = _add(data, home, "gin", 10)
    plenty = _add(data, home, "london_dry_gin", 500)
    assert _negroni(data, home)["state"] == READY
    stock = matching.Stock(data)
    assert stock.find("gin", home, need=30).item_id == plenty
    # Also when the recipe names the one that is nearly empty, and it says so.
    version = {**_version(("gin", 30, "ml"))}
    version["lines"][0]["item_id"] = little
    assert matching.match(stock, version, home)["lines"] == [{"how": "other_bottle", "item_id": plenty}]


def test_enough_at_another_bar_is_something_to_fetch(data, home) -> None:
    patio = bars.save_bar(data, {"name": "Patio"}, None, "u1")["id"]
    for one in ("campari", "sweet_vermouth"):
        _add(data, home, one)
    _add(data, home, "gin", 10)
    there = _add(data, patio, "gin", 100)
    found = _negroni(data, home)
    assert (found["state"], found["buy"]) == (FETCH, [])
    assert found["fetch"] == [{"ingredient_id": "gin", "item_id": there, "bar_id": patio}]


def test_two_lines_share_one_bottle(data, home) -> None:
    _add(data, home, "aged_rum", 70)
    stock = matching.Stock(data)
    assert matching.match(stock, _version(("rum", 40, "ml"), ("aged_rum", 30, "ml")), home)["state"] == READY
    short = matching.match(stock, _version(("rum", 40, "ml"), ("aged_rum", 40, "ml")), home)
    assert (short["state"], len(short["buy"])) == (SHORT, 1)
    assert [line and line["how"] for line in short["lines"]].count("not_enough") == 1


def test_a_not_enough_bottle_is_still_bought_beside_something_else(data, home) -> None:
    _add(data, home, "gin", 10)
    found = _negroni(data, home)
    assert sorted(found["buy"]) == ["campari", "gin", "sweet_vermouth"]


def test_a_top_up_takes_what_is_left_and_ounces_are_30_ml(data, home) -> None:
    _add(data, home, "tonic_water", 20)
    _add(data, home, "gin", 45)
    stock = matching.Stock(data)
    assert matching.match(stock, _version(("gin", 1.5, "oz"), ("tonic_water", None, "top_up")), home)["state"] == READY
    assert matching.match(stock, _version(("gin", 1.75, "oz")), home)["state"] == SHORT


def test_what_is_nearly_gone_is_in_buy_next(data, home) -> None:
    for one in ("campari", "sweet_vermouth"):
        _add(data, home, one)
    assert "gin" in [one["ingredient_id"] for one in matching.matches(data)["buy_next"]]
    gin = _add(data, home, "gin", 10)
    found = matching.matches(data)["buy_next"]
    assert "negroni.classic" in next(one for one in found if one["ingredient_id"] == "gin")["versions"]
    data["items"][gin]["remaining_ml"] = 400
    assert "gin" not in [one["ingredient_id"] for one in matching.matches(data)["buy_next"]]
