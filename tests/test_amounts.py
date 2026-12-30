"""How much is left in a bottle (SPEC §6a). The figures were worked out by hand, not by the code."""

from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
from typing import Any

import pytest

from custom_components.swizzle import amounts, bars, catalog, pours
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data

OZ = 28.349523125  # grams; an ounce on a scale


@pytest.fixture
def data() -> dict[str, Any]:
    data = empty_data()
    bars.ensure_start(data, "en")
    return data


def _add(data: dict[str, Any], ingredient_id: str = "vodka", **values: Any) -> dict[str, Any]:
    bar_id = values.pop("bar_id", next(iter(data["bars"])))
    return bars.add_item(data, {"bar_id": bar_id, "ingredient_id": ingredient_id, **values}, "u1")


def _refused(key: str):
    return pytest.raises(SwizzleError, check=lambda err: err.key == key)


def _pour(data: dict[str, Any], item: dict[str, Any], ml: float) -> None:
    """Pour that many ml from it, as a drink that is just that."""
    line = {"ingredient_id": item["ingredient_id"], "amount": ml, "unit": "ml", "item_id": item["id"]}
    changes = {"lines": [line]}
    pours.log(data, {"version_id": "daiquiri.classic", "bar_id": item["bar_id"], "changes": changes}, "u1", datetime.now(UTC))


# --- Done when: weighed, poured from and weighed again (SPEC §13) ---------------


@pytest.mark.parametrize(
    ("unit", "new", "now", "again", "first", "poured", "last"),
    [
        (1, 1220, 930, 873, 394.1, 334.1, 334.0),
        (OZ, 43.03, 32.80, 30.80, 394.1, 334.1, 334.3),
    ],
    ids=["grams", "ounces"],
)
def test_weighed_poured_and_weighed_again(data, unit, new, now, again, first, poured, last) -> None:
    vodka = _add(data, abv=40, size_ml=700)
    amounts.weigh(data, vodka["id"], new * unit, "new", None)
    assert amounts.empty_weight(data, vodka) == pytest.approx(556.3, abs=0.2)
    amounts.weigh(data, vodka["id"], now * unit, "now", None)
    assert vodka["remaining_ml"] == pytest.approx(first, abs=0.1)
    _pour(data, vodka, 60)
    assert vodka["remaining_ml"] == pytest.approx(poured, abs=0.1)
    amounts.weigh(data, vodka["id"], again * unit, "now", None)
    assert vodka["remaining_ml"] == pytest.approx(last, abs=0.1)


def test_with_both_weights_no_density_is_needed(data) -> None:
    vodka = _add(data, size_ml=700)
    amounts.weigh(data, vodka["id"], 1220, "new", None)
    amounts.weigh(data, vodka["id"], 556, "empty", None)
    bars.set_density(data, "vodka", 1.4)  # makes no difference
    amounts.weigh(data, vodka["id"], 930, "now", None)
    assert vodka["remaining_ml"] == pytest.approx(394.3, abs=0.05)
    _pour(data, vodka, 60)
    assert vodka["remaining_ml"] == pytest.approx(334.3, abs=0.05)
    amounts.weigh(data, vodka["id"], 873, "now", None)
    assert vodka["remaining_ml"] == pytest.approx(334.2, abs=0.05)


def test_something_heavy_with_only_the_empty_weight(data) -> None:
    grenadine = _add(data, "grenadine", size_ml=750)
    amounts.weigh(data, grenadine["id"], 480, "empty", None)
    assert grenadine["remaining_ml"] is None
    amounts.weigh(data, grenadine["id"], 1000, "now", None)
    assert grenadine["remaining_ml"] == pytest.approx(440.7, abs=0.05)
    _pour(data, grenadine, 22.5)
    assert grenadine["remaining_ml"] == pytest.approx(418.2, abs=0.05)
    amounts.weigh(data, grenadine["id"], 973, "now", None)
    assert grenadine["remaining_ml"] == pytest.approx(417.8, abs=0.05)


# --- Density ---------------------------------------------------------------------


def test_a_spirit_weighs_by_its_strength(data) -> None:
    assert amounts.of_strength(40) == pytest.approx(0.94805, abs=0.00001)
    assert (amounts.of_strength(0), amounts.of_strength(100)) == (0.99823, 0.78934)
    assert amounts.density(data, "vodka") == amounts.of_strength(40)
    assert amounts.density(data, "navy_strength_gin") == amounts.of_strength(57)
    assert amounts.density(data, "vodka", 45) == amounts.of_strength(45)


def test_the_nearest_density_in_the_tree_counts_and_the_users_goes_first(data) -> None:
    assert (amounts.density(data, "campari"), amounts.density(data, "drambuie")) == (1.06, 1.07)
    own = bars.save_ingredient(data, {"name": "Mine", "parent_id": "campari"}, None, "u1")
    assert amounts.density(data, own["id"]) == 1.06
    bars.set_glass(data, "campari", "rocks")
    bars.set_density(data, "campari", 1.09)
    assert amounts.density(data, own["id"]) == 1.09
    bars.set_glass(data, "campari", None)  # says nothing about the density
    assert data["ingredient_overrides"]["campari"] == {"id": "campari", "density": 1.09}
    bars.set_density(data, own["id"], 1.02)
    assert (amounts.density(data, own["id"]), amounts.density(data, "campari")) == (1.02, 1.09)
    bars.set_density(data, "campari", None)
    assert data["ingredient_overrides"] == {}


def test_every_measured_ingredient_has_a_sensible_density(data) -> None:
    for one in catalog.INGREDIENTS.values():
        if one["kind"] in amounts.MEASURED:
            assert 0.85 < amounts.density(data, one["id"]) < 1.4, one["id"]


# --- A weight that can't be right ---------------------------------------------------


def test_a_weight_that_cannot_be_right_is_not_kept(data) -> None:
    vodka = _add(data, size_ml=700)
    with _refused("empty_unknown"):
        amounts.weigh(data, vodka["id"], 930, "now", None)
    with _refused("weight_not_full"):
        amounts.weigh(data, vodka["id"], 600, "new", None)
    with _refused("weight_too_heavy"):
        amounts.weigh(data, vodka["id"], 3000, "new", None)
    assert (vodka["full_g"], vodka["amount_at"] is None) == (None, False)
    amounts.weigh(data, vodka["id"], 1220, "new", None)
    before = dict(vodka)
    for grams, key in ((500, "weight_too_low"), (557, "looks_empty"), (1300, "weight_too_high")):
        with _refused(key):
            amounts.weigh(data, vodka["id"], grams, "now", None)
    with _refused("weights_disagree"):
        amounts.weigh(data, vodka["id"], 900, "empty", None)
    assert vodka == before
    # A few grams over is a full bottle, not a wrong one.
    amounts.weigh(data, vodka["id"], 1223, "now", None)
    assert vodka["remaining_ml"] == 700


def test_what_is_not_poured_or_is_counted_is_not_measured(data) -> None:
    with _refused("not_measured"):
        amounts.set_amount(data, _add(data, "aromatic_bitters")["id"], 50, 200)
    beer = _add(data, "lager", count=6, size_ml=330)
    with _refused("counted"):
        amounts.set_amount(data, beer["id"], 100, None)
    with _refused("size_missing"):
        amounts.set_amount(data, _add(data)["id"], 100, None)
    with _refused("more_than_full"):
        amounts.set_amount(data, _add(data)["id"], 800, 700)


# --- Weights are remembered ---------------------------------------------------------


def test_the_next_bottle_of_the_same_brand_and_size_is_known(data) -> None:
    first = _add(data, label="North", size_ml=700)
    amounts.weigh(data, first["id"], 1220, "new", None)
    bars.delete_item(data, first["id"])
    assert _add(data, label=" north ", size_ml=700)["full_g"] == 1220
    assert _add(data, label="North", size_ml=1000)["full_g"] is None
    assert _add(data, label="South", size_ml=700)["full_g"] is None
    assert _add(data, "gin", label="North", size_ml=700)["full_g"] is None
    # Filled in later counts too, and another size is another bottle.
    later = _add(data)
    bars.save_item(data, {"label": "North", "size_ml": 700}, later["id"], None)
    assert later["full_g"] == 1220
    bars.save_item(data, {"size_ml": 1000}, later["id"], None)
    assert later["full_g"] is None


def test_without_a_brand_nothing_is_remembered(data) -> None:
    amounts.weigh(data, _add(data, size_ml=700)["id"], 1220, "new", None)
    assert data["bottles"] == {}
    assert _add(data, size_ml=700)["full_g"] is None


# --- Amount and status --------------------------------------------------------------


def test_nothing_left_is_out_and_out_has_nothing_left(data) -> None:
    vodka = _add(data, size_ml=700, remaining_ml=300)
    amounts.set_amount(data, vodka["id"], 0, None)
    assert vodka["status"] == "out"
    bars.set_status(data, vodka["id"], "have", date(2026, 12, 30))  # bought again: a full one
    assert (vodka["remaining_ml"], vodka["bought_on"]) == (700, "2026-12-30")
    bars.set_status(data, vodka["id"], "out", date(2026, 12, 30))
    assert vodka["remaining_ml"] == 0
    amounts.set_amount(data, vodka["id"], 350, None)
    assert (vodka["status"], vodka["remaining_ml"]) == ("have", 350)
    bars.save_item(data, {"count": 3}, vodka["id"], None)
    assert vodka["remaining_ml"] is None


def test_nobody_is_asked_for_an_amount(data) -> None:
    vodka = _add(data, size_ml=700)
    for status in ("low", "out", "have"):
        bars.set_status(data, vodka["id"], status, date(2026, 12, 30))
        assert vodka["remaining_ml"] is None


def test_a_spare_is_full(data) -> None:
    vodka = _add(data, size_ml=700, remaining_ml=100, spares=2)
    assert amounts.left(vodka) == 1500
    cart = bars.save_bar(data, {"name": "Cart"}, None, "u1")["id"]
    there = bars.move_item(data, vodka["id"], cart, 1, "u1")
    assert (there["remaining_ml"], there["spares"], there["size_ml"]) == (700, 0, 700)
    bars.open_spare(data, vodka["id"], date(2026, 12, 30))
    assert (vodka["remaining_ml"], vodka["spares"]) == (700, 0)


def test_bottles_of_two_sizes_stay_two_items(data) -> None:
    cart = bars.save_bar(data, {"name": "Cart"}, None, "u1")["id"]
    _add(data, bar_id=cart, size_ml=1000)
    small = _add(data, size_ml=700)
    assert bars.move_item(data, small["id"], cart, None, "u1") is small
    assert len(data["items"]) == 2


# --- Pouring and putting back ---------------------------------------------------------


def test_a_pour_goes_on_into_the_next_bottle_and_back(data) -> None:
    vodka = _add(data, size_ml=700, remaining_ml=20, spares=1, status="low", opened_on="2026-10-01")
    before = dict(vodka)
    took = amounts.take(vodka, 50, "2026-12-30")
    assert (vodka["remaining_ml"], vodka["spares"], vodka["status"], vodka["opened_on"]) == (670, 0, "have", "2026-12-30")
    amounts.put_back(vodka, took)
    assert {**vodka, "updated_at": 0} == {**before, "updated_at": 0}


def test_no_more_is_put_back_than_was_there(data) -> None:
    vodka = _add(data, size_ml=700, remaining_ml=20)
    took = amounts.take(vodka, 50, "2026-12-30")
    assert (took["ml"], vodka["remaining_ml"], vodka["status"]) == (20, 0, "out")
    amounts.put_back(vodka, took)
    assert (vodka["remaining_ml"], vodka["status"]) == (20, "have")


def test_nothing_is_put_back_once_it_was_weighed_again(data) -> None:
    vodka = _add(data, size_ml=700, remaining_ml=300)
    took = amounts.take(vodka, 50, "2026-12-30")
    amounts.set_amount(data, vodka["id"], 240, None)
    amounts.put_back(vodka, took)
    assert vodka["remaining_ml"] == 240


def test_the_stamp_says_since_when(data) -> None:
    vodka = _add(data, size_ml=700, remaining_ml=300)
    first = datetime.fromisoformat(vodka["amount_at"])
    assert timedelta(0) <= datetime.now(UTC) - first < timedelta(seconds=5)
    bars.save_item(data, {"notes": "Good", "status": "low"}, vodka["id"], None)
    assert datetime.fromisoformat(vodka["amount_at"]) == first
    amounts.set_amount(data, vodka["id"], 300, None)  # looked, and it was right
    assert datetime.fromisoformat(vodka["amount_at"]) > first
