"""The log (SPEC §4, Pour; §4a; §6a): what a pour takes, and what comes back."""

from __future__ import annotations

from copy import deepcopy
from datetime import UTC, date, datetime, timedelta
from typing import Any

import pytest

from custom_components.swizzle import amounts, bars, catalog, pours, recipes, wants
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data

U = "u1"


@pytest.fixture
def data() -> dict[str, Any]:
    data = empty_data()
    bars.ensure_start(data, "en")
    return data


@pytest.fixture
def home(data) -> str:
    return next(iter(data["bars"]))


def _refused(key: str):
    return pytest.raises(SwizzleError, check=lambda err: err.key == key)


def _now() -> datetime:
    return datetime.now(UTC)


def _add(data, bar_id, ingredient_id, left=None, **values) -> dict[str, Any]:
    if left is not None:
        values = {"size_ml": 700, "remaining_ml": left, **values}
    return bars.add_item(data, {"bar_id": bar_id, "ingredient_id": ingredient_id, **values}, U)


def _log(data, bar_id, version_id="negroni.classic", **values) -> dict[str, Any]:
    if "item_id" not in values:
        values["version_id"] = version_id
    return pours.log(data, {"bar_id": bar_id, **values}, U, _now())


@pytest.fixture
def negroni_bar(data, home) -> dict[str, dict[str, Any]]:
    """Gin and vermouth by the ml, Campari as most people have it."""
    return {
        "gin": _add(data, home, "gin", 300),
        "campari": _add(data, home, "campari"),
        "sweet_vermouth": _add(data, home, "sweet_vermouth", 100),
    }


def _state(data) -> dict[str, Any]:
    """The bar without when anything was changed."""
    return {k: {f: v for f, v in i.items() if f != "updated_at"} for k, i in deepcopy(data["items"]).items()}


def test_a_drink_lowers_what_is_kept_track_of(data, home, negroni_bar) -> None:
    before = _state(data)
    pour = _log(data, home, servings=2)
    assert [(i["remaining_ml"], i["status"]) for i in negroni_bar.values()] == [(240, "have"), (None, "have"), (40, "have")]
    used = {one["item_id"]: one["ml"] for one in pour["items_used"]}
    assert {i["id"]: 60 for i in negroni_bar.values()}.items() <= used.items()
    assert (pour["drink_id"], pour["bar_id"], pour["made_by"], pour["servings"]) == ("negroni", home, U, 2)
    pours.delete(data, pour["id"])
    assert (_state(data), data["pours"]) == (before, {})


def test_servings_are_drinks_not_batches(data, home) -> None:
    gin = _add(data, home, "gin", 700)
    punch = recipes.add_drink(
        data,
        {"name": "Punch"},
        {"name": "Bowl", "glass": "punch_cup", "serves": 8, "lines": [{"ingredient_id": "gin", "amount": 400, "unit": "ml"}]},
        U,
    )
    version = recipes.versions_of(data, punch["id"])[0]
    _log(data, home, version["id"], servings=2)
    assert gin["remaining_ml"] == 600


def test_a_correction_puts_back_and_takes_again(data, home, negroni_bar) -> None:
    patio = bars.save_bar(data, {"name": "Patio"}, None, U)["id"]
    there = _add(data, patio, "gin", 500)
    gin = negroni_bar["gin"]
    pour = _log(data, home)
    pours.save(data, pour["id"], {"servings": 3}, _now())
    assert (gin["remaining_ml"], negroni_bar["sweet_vermouth"]["remaining_ml"]) == (210, 10)
    pours.save(data, pour["id"], {"servings": 1, "bar_id": patio}, _now())
    assert (gin["remaining_ml"], there["remaining_ml"]) == (300, 470)
    line = {"ingredient_id": "gin", "amount": 45, "unit": "ml"}
    pours.save(data, pour["id"], {"bar_id": home, "changes": {"lines": [line]}}, _now())
    assert (gin["remaining_ml"], there["remaining_ml"], negroni_bar["sweet_vermouth"]["remaining_ml"]) == (255, 500, 100)
    # What is only told moves nothing.
    pours.save(data, pour["id"], {"for": "A friend", "notes": "Good"}, _now())
    assert (gin["remaining_ml"], pour["for"]) == (255, "A friend")
    pours.save(data, pour["id"], {"changes": None}, _now())
    assert (gin["remaining_ml"], pour["changes"]) == (270, None)


def test_a_correction_stays_with_the_bottle_it_was_poured_from(data, home) -> None:
    first = _add(data, home, "gin", 300)
    pour = _log(data, home)
    second = _add(data, home, "london_dry_gin", 700)
    first["status"] = "low"  # so the other would be picked now
    pours.save(data, pour["id"], {"servings": 2}, _now())
    assert (first["remaining_ml"], second["remaining_ml"]) == (240, 700)


def test_a_bottle_kept_out_of_drinks_is_not_poured_from(data, home) -> None:
    best = _add(data, home, "bourbon", 700, label="Sunday best", unmixed=True)
    plain = _add(data, home, "bourbon", 500)
    _log(data, home, "old_fashioned.classic")
    assert best["remaining_ml"] == 700 and plain["remaining_ml"] < 500
    glass = pours.log(data, {"bar_id": home, "item_id": best["id"]}, U, _now())
    assert best["remaining_ml"] < 700 and glass["items_used"]


def test_what_was_poured_before_it_was_kept_out_was_poured(data, home) -> None:
    """Correcting an old pour doesn't move it to another bottle."""
    best = _add(data, home, "gin", 300)
    pour = _log(data, home)
    other = _add(data, home, "gin", 700)
    bars.save_item(data, {"unmixed": True}, best["id"], U)
    pours.save(data, pour["id"], {"servings": 2}, _now())
    assert (best["remaining_ml"], other["remaining_ml"]) == (240, 700)


def test_a_pour_from_before_it_was_weighed_takes_nothing(data, home, negroni_bar) -> None:
    gin = negroni_bar["gin"]
    late = _log(data, home, made_on=pours.utc(_now() - timedelta(hours=2)))
    assert gin["remaining_ml"] == 300
    pours.delete(data, late["id"])
    assert gin["remaining_ml"] == 300
    # Weighed after the pour: the scale has seen it, so taking the pour back changes nothing.
    pour = _log(data, home)
    amounts.set_amount(data, gin["id"], 265, None)
    pours.save(data, pour["id"], {"servings": 2}, _now())
    assert gin["remaining_ml"] == 265
    pours.delete(data, pour["id"])
    assert gin["remaining_ml"] == 265


def test_the_next_bottle_is_opened_and_closed_again(data, home) -> None:
    gin = _add(data, home, "gin", 10, spares=1)
    before = _state(data)
    pour = _log(data, home)
    assert (gin["remaining_ml"], gin["spares"]) == (680, 0) and gin["opened_on"]
    pours.delete(data, pour["id"])
    assert _state(data) == before


def test_no_more_is_taken_than_there_is(data, home) -> None:
    gin = _add(data, home, "gin", 10)
    pour = _log(data, home)
    assert (gin["remaining_ml"], gin["status"]) == (0, "out")
    pours.delete(data, pour["id"])
    assert (gin["remaining_ml"], gin["status"]) == (10, "have")


def test_a_fetched_bottle_is_lowered_where_it_stands(data, home) -> None:
    patio = bars.save_bar(data, {"name": "Patio"}, None, U)["id"]
    gin = _add(data, patio, "gin", 300)
    _log(data, home)
    assert gin["remaining_ml"] == 270


def test_cans_are_counted(data, home) -> None:
    tonic = _add(data, home, "tonic_water", count=6, size_ml=200)
    pint = _add(data, home, "ginger_beer", count=4)
    soda = _add(data, home, "soda_water", count=2, size_ml=1500)
    limes = _add(data, home, "lime", count=5)
    tall = {"lines": [{"ingredient_id": i, "amount": a, "unit": "ml"} for i, a in (("tonic_water", 150), ("ginger_beer", 100), ("soda_water", 50))] + [{"ingredient_id": "lime", "amount": 1, "unit": "wedge"}]}
    pour = _log(data, home, servings=3, changes=tall)  # 450 ml of tonic is three cans
    assert [i["count"] for i in (tonic, pint, soda, limes)] == [3, 1, 2, 5]
    pours.delete(data, pour["id"])
    assert [i["count"] for i in (tonic, pint, soda, limes)] == [6, 4, 2, 5]


def test_served_as_it_is(data, home) -> None:
    beer = _add(data, home, "lager", count=1)
    wine = _add(data, home, "red_wine", 700)
    whisky = _add(data, home, "scotch")
    pour = _log(data, home, item_id=beer["id"], serving="bottle")
    assert (beer["count"], beer["status"], pour["version_id"], pour["serving"]) == (0, "out", None, "bottle")
    pours.delete(data, pour["id"])
    assert (beer["count"], beer["status"]) == (1, "have")
    glass = _log(data, home, item_id=wine["id"], servings=2)
    assert (wine["remaining_ml"], glass["serving"]) == (400, "glass")
    data["settings"]["glass_ml"] = {"wine": 125}
    pours.save(data, glass["id"], {"servings": 1}, _now())
    assert wine["remaining_ml"] == 575
    pours.save(data, glass["id"], {"serving": "bottle"}, _now())
    assert (wine["remaining_ml"], wine["status"]) == (0, "out")
    _log(data, home, item_id=whisky["id"])
    assert whisky["status"] == "have"
    # A glass from a counted beer opens nothing that is counted.
    _log(data, home, item_id=beer["id"], serving="glass")
    assert beer["count"] == 1


def test_what_was_made_as_the_recipe_says_is_no_change(data, home) -> None:
    classic = catalog.VERSIONS["negroni.classic"]
    same = {"lines": classic["lines"], "garnish": classic["garnish"]}
    assert _log(data, home, changes=same)["changes"] is None


def test_saved_as_a_new_version(data, home) -> None:
    line = {"ingredient_id": "gin", "amount": 45, "unit": "ml"}
    pour = _log(data, home, changes={"lines": [line]})
    values = {"name": "Mine", "based_on": "negroni.classic", "glass": "rocks", **pour["changes"]}
    made = pours.keep_as_version(data, pour["id"], "negroni", values, U)
    assert (pour["version_id"], pour["changes"], pour["drink_id"]) == (made["id"], None, "negroni")
    with _refused("not_found"):
        pours.keep_as_version(data, pour["id"], "daiquiri", values, U)
    assert len(data["versions"]) == 1


def test_the_log_outlives_what_it_speaks_of(data, home, negroni_bar) -> None:
    made = recipes.add_version(
        data, "negroni", {"name": "Mine", "glass": "rocks", "lines": [{"ingredient_id": "gin", "amount": 30, "unit": "ml"}]}, U
    )
    pour = _log(data, home, made["id"])
    recipes.delete_version(data, made["id"])
    assert (pour["version_id"], pour["drink_id"], pour["gone"]["version"]) == (None, "negroni", "Mine")
    pours.save(data, pour["id"], {"servings": 2}, _now())  # it still knows what was in it
    assert negroni_bar["gin"]["remaining_ml"] == 240

    drink = recipes.add_drink(data, {"name": "Own"}, {"name": "First", "glass": "rocks", "lines": made["lines"]}, U)
    other = _log(data, home, recipes.versions_of(data, drink["id"])[0]["id"])
    recipes.delete_drink(data, drink["id"])
    assert (other["drink_id"], other["gone"]["drink"], other["gone"]["version"]) == (None, "Own", "First")

    own = bars.save_ingredient(data, {"name": "Farm ale", "parent_id": "ale"}, None, U)["id"]
    ale = _add(data, home, own, label="Number 4")
    served = _log(data, home, item_id=ale["id"])
    bars.delete_item(data, ale["id"])
    assert (served["item_id"], served["gone"]["label"], served["gone"]["ingredient_id"]) == (None, "Number 4", own)
    with _refused("ingredient_in_use"):
        bars.delete_ingredient(data, own)
    pours.save(data, served["id"], {"servings": 2, "serving": "bottle"}, _now())
    pours.delete(data, served["id"])
    bars.delete_ingredient(data, own)


def test_a_bar_can_go_and_its_pours_stay(data, home) -> None:
    patio = bars.save_bar(data, {"name": "Patio"}, None, U)["id"]
    pour = _log(data, patio)
    bars.put_away(data, patio, True)
    pours.save(data, pour["id"], {"servings": 2}, _now())
    bars.delete_bar(data, patio)
    assert (pour["bar_id"], pour["gone"]) == (None, {"bar": "Patio"})
    pours.save(data, pour["id"], {"servings": 1}, _now())


def test_a_merged_bottle_takes_its_pours_along(data, home) -> None:
    patio = bars.save_bar(data, {"name": "Patio"}, None, U)["id"]
    there = _add(data, patio, "lager", count=2)
    beer = _add(data, home, "lager", count=3)
    pour = _log(data, home, item_id=beer["id"], serving="bottle")
    bars.move_item(data, beer["id"], patio, None, U)
    assert (pour["item_id"], there["count"]) == (there["id"], 4)


def test_ratings_are_everybodys_own(data, home) -> None:
    pour = _log(data, home, rating=4.5)
    pours.rate(data, pour["id"], "u2", 3)
    assert pour["ratings"] == {U: 4.5, "u2": 3}
    pours.rate(data, pour["id"], U, None)
    assert pour["ratings"] == {"u2": 3}


def test_made_is_off_the_want_to_make_list(data, home) -> None:
    want = wants.add(data, {"drink_id": "negroni"}, U)
    first, second = _log(data, home), _log(data, home)
    assert want["done_on"] == _now().date().isoformat()
    pours.delete(data, first["id"])
    assert want["done_on"]  # it was made another time too
    pours.delete(data, second["id"])
    assert want["done_on"] is None
    # Ticked off by hand is not the log's to change.
    wants.tick(data, want["id"], True, date(2026, 12, 1))
    pours.delete(data, _log(data, home)["id"])
    assert want["done_on"] == "2026-12-01"


def test_the_day_is_the_homes(data, home) -> None:
    from zoneinfo import ZoneInfo

    evening = datetime(2026, 12, 29, 21, 30, tzinfo=ZoneInfo("America/Chicago"))  # the 30th in UTC
    want = wants.add(data, {"drink_id": "negroni"}, U)
    pour = pours.log(data, {"bar_id": home, "version_id": "negroni.classic"}, U, evening)
    assert (want["done_on"], pour["made_on"]) == ("2026-12-29", "2026-12-30T03:30:00+00:00")


def test_what_is_refused_leaves_no_trace(data, home, negroni_bar) -> None:
    before = _state(data)
    for values, key in (
        ({"version_id": None}, "not_found"),
        ({"bar_id": "nowhere"}, "not_found"),
        ({"made_on": pours.utc(_now() + timedelta(days=1))}, "in_the_future"),
        ({"changes": {"lines": []}}, "lines_missing"),
    ):
        with _refused(key):
            pours.log(data, {"version_id": "negroni.classic", "bar_id": home, **values}, U, _now())
    assert (_state(data), data["pours"]) == (before, {})


def test_favourites(data) -> None:
    """A version is one by itself: the others of its drink aren't, and don't follow it (SPEC §10)."""
    line = {"ingredient_id": "gin", "amount": 45}
    mine = recipes.add_version(data, "negroni", {"name": "Mine", "glass": "rocks", "lines": [line]}, U)["id"]
    pours.favourite(data, mine, U, True)
    pours.favourite(data, "daiquiri.classic", U, True)
    pours.favourite(data, "negroni.classic", "u2", True)
    pours.favourite(data, mine, "u2", True)
    pours.favourite(data, "negroni.classic", "u2", False)
    assert data["favourites"] == {U: [mine, "daiquiri.classic"], "u2": [mine]}
    with _refused("not_found"):
        pours.favourite(data, "negroni", U, True)
    recipes.set_house_version(data, mine)
    assert data["favourites"]["u2"] == [mine]
    recipes.delete_version(data, mine)
    assert data["favourites"] == {U: ["daiquiri.classic"], "u2": []}


def test_a_favourite_drink_becomes_its_house_version(data) -> None:
    """What was stored until version 17, once and for all."""
    line = {"ingredient_id": "gin", "amount": 45}
    mine = recipes.add_version(data, "negroni", {"name": "Mine", "glass": "rocks", "lines": [line]}, U)["id"]
    recipes.set_house_version(data, mine)
    data["favourites"] = {U: ["negroni", "daiquiri", "deleted", mine], "u2": []}
    for _ in range(2):
        pours.favourites_by_version(data)
        assert data["favourites"] == {U: [mine, "daiquiri.classic"], "u2": []}


def test_a_glass_from_a_bowl_takes_its_share(data, home) -> None:
    """The rum punch makes ten, with 480 ml of rum."""
    rum = _add(data, home, "aged_rum", 700)
    pour = _log(data, home, "rum_punch.classic", servings=1)
    assert rum["remaining_ml"] == 652
    pours.delete(data, pour["id"])
    _log(data, home, "rum_punch.classic", servings=10)
    assert rum["remaining_ml"] == 220


def test_what_is_dropped_in_or_served_beside_is_poured_too(data, home) -> None:
    whiskey, beer = _add(data, home, "whiskey", 700), _add(data, home, "beer", count=6)
    _log(data, home, "boilermaker.classic")
    assert (whiskey["remaining_ml"], beer["count"]) == (670, 5)
    bitter, energy = _add(data, home, "jagermeister", 500), _add(data, home, "energy_drink", count=4, size_ml=250)
    _log(data, home, "jagerbomb.classic")
    assert (bitter["remaining_ml"], energy["count"]) == (470, 3)
