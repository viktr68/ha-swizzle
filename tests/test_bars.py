"""Bars, items and ingredients: the rules (SPEC §4, §6), without Home Assistant."""

from __future__ import annotations

from datetime import date
from typing import Any

import pytest

from custom_components.swizzle import bars
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data

TODAY = date(2026, 12, 30)


@pytest.fixture
def data() -> dict[str, Any]:
    data = empty_data()
    assert bars.ensure_start(data, "en")
    return data


@pytest.fixture
def home(data: dict[str, Any]) -> str:
    return next(iter(data["bars"]))


@pytest.fixture
def cart(data: dict[str, Any]) -> str:
    return bars.save_bar(data, {"name": "Cart"}, None, "u1")["id"]


def _add(data: dict[str, Any], bar_id: str | None, ingredient_id: str = "vodka", **values: Any) -> dict:
    return bars.add_item(data, {"bar_id": bar_id, "ingredient_id": ingredient_id, **values}, "u1")


def _refused(key: str):
    return pytest.raises(SwizzleError, check=lambda err: err.key == key)


# --- Bars ---


def test_starting_twice_adds_nothing(data) -> None:
    assert not bars.ensure_start(data, "sv")
    assert len(data["bars"]) == 1


def test_removed_places_do_not_come_back(data) -> None:
    bars.save_locations(data, [])
    assert not bars.ensure_start(data, "en")


def test_a_bar_is_made_and_changed(data) -> None:
    bar = bars.save_bar(data, {"name": "Patio", "icon": "mdi:grill"}, None, "u1")
    assert (bar["away"], bar["created_by"]) == (False, "u1")
    bars.save_bar(data, {"name": "Garden"}, bar["id"], "u2")
    assert (bar["name"], bar["icon"], bar["created_by"]) == ("Garden", "mdi:grill", "u1")
    with _refused("name_missing"):
        bars.save_bar(data, {}, None, "u1")


def test_one_bar_stays_in_use(data, home, cart) -> None:
    bars.put_away(data, cart, True)
    with _refused("last_bar"):
        bars.put_away(data, home, True)
    with _refused("last_bar"):
        bars.delete_bar(data, home)
    bars.put_away(data, cart, False)
    bars.delete_bar(data, home)
    with _refused("last_bar"):
        bars.delete_bar(data, cart)


def test_putting_a_bar_away_keeps_what_is_in_it(data, cart) -> None:
    item = _add(data, cart, status="low", opened_on="2026-10-01")
    before = dict(item)
    bars.put_away(data, cart, True)
    bars.put_away(data, cart, False)
    assert data["items"][item["id"]] == before


def test_a_bar_with_something_in_it_is_not_deleted(data, cart) -> None:
    item = _add(data, cart)
    with _refused("bar_has_items"):
        bars.delete_bar(data, cart)
    bars.move_item(data, item["id"], None, None, "u1")
    bars.delete_bar(data, cart)
    assert cart not in data["bars"]


# --- Items ---


@pytest.mark.parametrize(
    ("ingredient_id", "serve"), [("ipa", True), ("rioja", True), ("port", True), ("bourbon", False), ("lime", False),
     ("cola", True), ("tonic_water", True), ("root_beer", True), ("still_water", True), ("sparkling_water", True),
     ("coffee", False), ("milk_coffee", False), ("smoked_tea", False), ("mate", False), ("coconut_water", False),
     ("lemon_juice", False), ("water", False)],
)
def test_what_is_served_as_it_is(data, home, ingredient_id, serve) -> None:
    assert _add(data, home, ingredient_id)["serve"] is serve
    assert _add(data, home, ingredient_id, serve=not serve)["serve"] is not serve


def test_an_item_points_at_things_that_exist(data, home) -> None:
    for wrong in ({"bar_id": "x"}, {"ingredient_id": "x"}, {"ingredient_id": None}, {"location": "x"}):
        with _refused("not_found"):
            bars.add_item(data, {"bar_id": home, "ingredient_id": "gin", **wrong}, "u1")
    assert data["items"] == {}


def test_only_the_fields_sent_are_changed(data, home) -> None:
    item = _add(data, home, label="Absolut", spares=2)
    bars.save_item(data, {"notes": "Gift"}, item["id"], "u2")
    assert (item["label"], item["spares"], item["notes"], item["created_by"]) == ("Absolut", 2, "Gift", "u1")


def test_count_and_status_agree(data, home) -> None:
    limes = _add(data, home, "lime", count=4)
    bars.save_item(data, {"count": 0}, limes["id"], "u1")
    assert limes["status"] == "out"
    bars.set_status(data, limes["id"], "have", TODAY)
    assert (limes["status"], limes["count"]) == ("have", None)
    bars.save_item(data, {"count": 6}, limes["id"], "u1")
    bars.set_status(data, limes["id"], "out", TODAY)
    assert limes["count"] == 0
    bars.save_item(data, {"status": "have", "count": 3}, limes["id"], "u1")
    assert (limes["status"], limes["count"]) == ("have", 3)


def test_having_it_again_is_a_new_bottle(data, home) -> None:
    item = _add(data, home, "sweet_vermouth", opened_on="2026-09-01", best_before="2026-12-01", bought_on="2026-08-01")
    bars.set_status(data, item["id"], "low", TODAY)
    bars.set_status(data, item["id"], "have", TODAY)
    assert item["opened_on"] == "2026-09-01"  # the same bottle all along
    bars.set_status(data, item["id"], "out", TODAY)
    assert item["opened_on"] == "2026-09-01"
    bars.set_status(data, item["id"], "have", TODAY)
    assert (item["bought_on"], item["opened_on"], item["best_before"]) == ("2026-12-30", None, None)


def test_opening_a_spare(data, home) -> None:
    item = _add(data, home, spares=1, status="out")
    bars.open_spare(data, item["id"], TODAY)
    assert (item["status"], item["spares"], item["opened_on"]) == ("have", 0, "2026-12-30")
    with _refused("no_spares"):
        bars.open_spare(data, item["id"], TODAY)


# --- Moving ---


def test_the_same_bottle_at_two_bars_is_two_items(data, home, cart) -> None:
    a, b = _add(data, home, label="Absolut"), _add(data, cart, label="Absolut")
    bars.set_status(data, a["id"], "out", TODAY)
    assert b["status"] == "have"


def test_moving_an_item(data, home, cart) -> None:
    shelf = data["settings"]["locations"][0]["id"]
    item = _add(data, home, label="Absolut", location=shelf, spares=1)
    moved = bars.move_item(data, item["id"], cart, None, "u1")
    assert moved is item
    assert (item["bar_id"], item["location"], item["spares"]) == (cart, None, 1)
    with _refused("same_bar"):
        bars.move_item(data, item["id"], cart, None, "u1")
    with _refused("not_found"):
        bars.move_item(data, item["id"], "x", None, "u1")


def test_moving_one_spare_makes_an_item(data, home, cart) -> None:
    item = _add(data, home, label="Absolut", spares=2, opened_on="2026-12-01", status="low", notes="Mine")
    moved = bars.move_item(data, item["id"], cart, 1, "u2")
    assert (item["bar_id"], item["spares"], item["status"]) == (home, 1, "low")
    assert (moved["bar_id"], moved["label"], moved["spares"]) == (cart, "Absolut", 0)
    # An unopened bottle: what was true of the open one doesn't follow it.
    assert (moved["status"], moved["opened_on"], moved["notes"]) == ("have", None, None)
    for wrong in (0, 2):
        with _refused("bad_quantity"):
            bars.move_item(data, item["id"], cart, wrong, "u1")


def test_moving_a_spare_to_a_bar_that_has_it(data, home, cart) -> None:
    item, there = _add(data, home, label="Absolut", spares=3), _add(data, cart, label=" absolut ")
    assert bars.move_item(data, item["id"], cart, 1, "u1") is there
    assert (item["spares"], there["spares"]) == (2, 1)
    # Where it had run out, one becomes the bottle in use.
    bars.set_status(data, there["id"], "out", TODAY)
    bars.move_item(data, item["id"], cart, 2, "u1")
    assert (item["spares"], there["status"], there["spares"]) == (0, "have", 2)


def test_moving_part_of_a_count(data, home) -> None:
    limes = _add(data, home, "lime", count=6, bought_on="2026-12-28")
    shared = bars.move_item(data, limes["id"], None, 2, "u1")
    assert (limes["count"], shared["count"], shared["bar_id"], shared["bought_on"]) == (4, 2, None, "2026-12-28")
    bars.move_item(data, limes["id"], None, 1, "u1")
    assert (limes["count"], shared["count"]) == (3, 3)
    # The rest of them is all of it: one item is left.
    bars.move_item(data, limes["id"], None, 3, "u1")
    assert list(data["items"].values()) == [shared]
    assert shared["count"] == 6


def test_moving_all_of_it_to_a_bar_that_has_it(data, home, cart) -> None:
    item, there = _add(data, home, spares=1, notes="Gift"), _add(data, cart)
    assert bars.move_item(data, item["id"], cart, None, "u1") is there
    assert list(data["items"]) == [there["id"]]
    assert (there["spares"], there["notes"]) == (2, "Gift")


def test_two_open_bottles_stay_two_items(data, home, cart) -> None:
    item, there = _add(data, home, opened_on="2026-12-01"), _add(data, cart)
    bars.move_item(data, item["id"], cart, None, "u1")
    assert len(data["items"]) == 2
    assert (item["bar_id"], there["spares"]) == (cart, 0)


def test_an_open_bottle_replaces_one_that_ran_out(data, home, cart) -> None:
    item = _add(data, home, opened_on="2026-12-01", status="low")
    there = _add(data, cart, status="out", opened_on="2026-01-01")
    bars.move_item(data, item["id"], cart, None, "u1")
    assert list(data["items"]) == [there["id"]]
    assert (there["status"], there["opened_on"], there["spares"]) == ("low", "2026-12-01", 0)


def test_another_vintage_is_another_thing(data, home, cart) -> None:
    item = _add(data, home, "rioja", label="Crianza", vintage=2020)
    _add(data, cart, "rioja", label="Crianza", vintage=2021)
    bars.move_item(data, item["id"], cart, None, "u1")
    assert len(data["items"]) == 2


# --- Ingredients ---


def test_own_ingredients_follow_the_tree(data, home) -> None:
    barrel = bars.save_ingredient(data, {"name": "Barrel-aged gin", "parent_id": "gin", "kind": "juice"}, None, "u1")
    assert barrel["kind"] == "spirit"  # its parent's, whatever was sent
    assert _add(data, home, barrel["id"])["serve"] is False
    craft = bars.save_ingredient(data, {"name": "Craft cola", "parent_id": "cola"}, None, "u1")
    cherry = bars.save_ingredient(data, {"name": "Cherry cola", "parent_id": craft["id"]}, None, "u1")
    assert _add(data, home, cherry["id"])["serve"] is True  # what is above it says so
    mixer = bars.save_ingredient(data, {"name": "House mixer", "kind": "mixer"}, None, "u1")
    assert _add(data, home, mixer["id"])["serve"] is False  # nobody says: its kind decides
    top = bars.save_ingredient(data, {"name": "Shrub", "kind": "syrup"}, None, "u1")
    under = bars.save_ingredient(data, {"name": "Raspberry shrub", "parent_id": top["id"]}, None, "u1")
    assert under["kind"] == "syrup"
    bars.save_ingredient(data, {"parent_id": "tonic_water"}, top["id"], "u1")
    assert (top["kind"], under["kind"], top["name"]) == ("mixer", "mixer", "Shrub")
    for parent in (top["id"], under["id"]):
        with _refused("under_itself"):
            bars.save_ingredient(data, {"parent_id": parent}, top["id"], "u1")


def test_what_an_ingredient_needs(data) -> None:
    with _refused("name_missing"):
        bars.save_ingredient(data, {"kind": "syrup"}, None, "u1")
    with _refused("kind_missing"):
        bars.save_ingredient(data, {"name": "Shrub"}, None, "u1")
    with _refused("not_found"):
        bars.save_ingredient(data, {"name": "Shrub", "parent_id": "x"}, None, "u1")
    with _refused("not_found"):  # a built-in one is read-only
        bars.save_ingredient(data, {"name": "Jin"}, "gin", "u1")
    assert data["ingredients"] == {}


def test_an_ingredient_in_use_is_not_deleted(data, home) -> None:
    top = bars.save_ingredient(data, {"name": "Shrub", "kind": "syrup"}, None, "u1")
    under = bars.save_ingredient(data, {"name": "Raspberry shrub", "parent_id": top["id"]}, None, "u1")
    item = _add(data, home, under["id"])
    for ingredient in (top, under):
        with _refused("ingredient_in_use"):
            bars.delete_ingredient(data, ingredient["id"])
    bars.delete_item(data, item["id"])
    bars.delete_ingredient(data, under["id"])
    bars.delete_ingredient(data, top["id"])
    with _refused("not_found"):
        bars.delete_ingredient(data, "gin")


# --- Places ---


def test_places(data, home) -> None:
    shelf, fridge, _freezer = data["settings"]["locations"]
    a, b = _add(data, home, location=shelf["id"]), _add(data, home, location=fridge["id"])
    saved = bars.save_locations(data, [{"id": fridge["id"], "name": "Wine fridge"}, {"name": "Drawer"}])
    assert [p["name"] for p in saved] == ["Wine fridge", "Drawer"]
    assert (a["location"], b["location"]) == (None, fridge["id"])
    with _refused("not_found"):
        bars.save_locations(data, [{"id": shelf["id"], "name": "Shelf"}])
    with _refused("name_missing"):
        bars.save_locations(data, [{"name": None}])
    with _refused("not_found"):
        bars.save_locations(data, [saved[0], saved[0]])
    assert data["settings"]["locations"] == saved
