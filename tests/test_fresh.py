"""How long things keep, what to use first, swaps and the "flavoured" switch (SPEC §5, §6b, §7c)."""

from __future__ import annotations

from contextlib import contextmanager
from datetime import UTC, date, datetime, timedelta
from typing import Any

import pytest

from custom_components.swizzle import amounts, bars, catalog, fresh, matching, pours, recipes
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data

pytestmark = pytest.mark.usefixtures("checked_recipes")

TODAY = date(2026, 6, 15)


@contextmanager
def _refused(key: str):
    with pytest.raises(SwizzleError) as err:
        yield
    assert err.value.key == key


def _ago(days: int) -> str:
    return (TODAY - timedelta(days=days)).isoformat()


@pytest.fixture
def data() -> dict[str, Any]:
    data = empty_data()
    bars.ensure_start(data, "en")
    return data


@pytest.fixture
def home(data) -> str:
    return next(iter(data["bars"]))


def _add(data, one: str, **more: Any) -> dict[str, Any]:
    return bars.add_item(data, {"bar_id": next(iter(data["bars"])), "ingredient_id": one, **more}, None)


def _state(data, item: dict[str, Any]) -> str | None:
    said = fresh.of(data, item, TODAY)
    return said and said["state"]


def _drink(data, *asks: str) -> str:
    first = {"name": "One", "glass": "rocks", "method": "build", "lines": [{"ingredient_id": one, "amount": 30} for one in asks]}
    return recipes.house_version(data, recipes.add_drink(data, {"name": "Test"}, first, None)["id"])["id"]


def _at(data, version_id: str) -> dict[str, Any]:
    return matching.matches(data, TODAY)["bars"][next(iter(data["bars"]))]["versions"][version_id]


# --- The window -----------------------------------------------------------------


def test_the_nearest_in_the_tree_says_how_long(data) -> None:
    assert fresh.days(data, "sweet_vermouth") == 60  # from vermouth
    assert fresh.days(data, "gin") is None and fresh.days(data, "campari") is None
    assert fresh.days(data, "maple_syrup") is None  # 0: it keeps, whatever other syrups do
    assert fresh.counts_from(data, "sweet_vermouth") == fresh.OPENED
    assert {fresh.counts_from(data, one) for one in ("lime", "mint", "egg")} == {fresh.BOUGHT}

    fresh.set_days(data, "vermouth", 90)
    assert fresh.days(data, "sweet_vermouth") == 90
    fresh.set_days(data, "sweet_vermouth", 0)
    assert (fresh.days(data, "sweet_vermouth"), fresh.days(data, "dry_vermouth")) == (None, 90)
    fresh.set_days(data, "sweet_vermouth", None)
    fresh.set_days(data, "vermouth", None)
    # Back to Swizzle's own, and nothing is left behind.
    assert fresh.days(data, "sweet_vermouth") == 60 and not data["ingredient_overrides"]
    # The built-in data is never changed.
    assert catalog.INGREDIENTS["vermouth"]["fresh_days"] == 60


def test_every_perishable_kind_has_a_window() -> None:
    data = empty_data()
    for one in catalog.INGREDIENTS.values():
        if one["kind"] in ("wine", "fortified_wine", "fresh", "dairy_egg", "juice"):
            assert fresh.days(data, one["id"]), one["id"]


@pytest.mark.parametrize(
    ("days", "state"), [(0, None), (45, None), (46, "close"), (60, "close"), (61, "past"), (400, "past")]
)
def test_an_open_vermouth(data, days: int, state: str | None) -> None:
    item = _add(data, "sweet_vermouth", opened_on=_ago(days))
    said = fresh.of(data, item, TODAY)
    assert (said["state"], said["why"], said["from"], said["days"]) == (state, "opened", "opened", 60)
    assert said["until"] == (TODAY + timedelta(days=60 - days)).isoformat()


def test_without_a_day_nothing_is_said(data) -> None:
    said = fresh.of(data, _add(data, "sweet_vermouth"), TODAY)
    assert said == {"days": 60, "from": "opened", "until": None, "why": None, "state": None}
    assert fresh.of(data, _add(data, "gin", opened_on=_ago(900)), TODAY) is None
    # Bought isn't opened.
    assert _state(data, _add(data, "sweet_vermouth", bought_on=_ago(900))) is None


def test_best_before_counts_for_everything(data) -> None:
    assert _state(data, _add(data, "lager", best_before=_ago(1))) == "past"
    assert _state(data, _add(data, "lager", best_before=_ago(0))) == "close"
    assert _state(data, _add(data, "lager", best_before=_ago(-14))) == "close"
    assert _state(data, _add(data, "lager", best_before=_ago(-15))) is None
    # The first of the two days counts.
    said = fresh.of(data, _add(data, "sweet_vermouth", opened_on=_ago(10), best_before=_ago(2)), TODAY)
    assert (said["state"], said["why"]) == ("past", "best_before")


def test_what_is_out_has_no_flag(data) -> None:
    assert _state(data, _add(data, "sweet_vermouth", opened_on=_ago(300), status="out")) is None
    assert _state(data, _add(data, "sweet_vermouth", opened_on=_ago(300), status="out", spares=2)) is None


# --- One tap ----------------------------------------------------------------------


def test_opened_today(data) -> None:
    item = _add(data, "sweet_vermouth", best_before=_ago(-200), status="low")
    fresh.begin(data, item["id"], TODAY)
    # It was open all along: still low, and what is printed on it still holds.
    assert (item["opened_on"], item["status"], item["best_before"]) == (TODAY.isoformat(), "low", _ago(-200))


def test_a_new_one_opened(data) -> None:
    item = _add(data, "sweet_vermouth", opened_on=_ago(100), best_before=_ago(5), status="low", size_ml=750, remaining_ml=80, not_first=True)
    fresh.begin(data, item["id"], TODAY)
    assert (item["opened_on"], item["status"], item["best_before"], item["remaining_ml"], item["not_first"]) == (
        TODAY.isoformat(), "have", None, 750, False,
    )
    bars.save_item(data, {"spares": 1, "opened_on": _ago(100)}, item["id"], None)
    fresh.begin(data, item["id"], TODAY)
    assert (item["spares"], item["opened_on"]) == (0, TODAY.isoformat())


def test_bought_limes(data) -> None:
    limes = bars.add_item(data, {"ingredient_id": "lime", "bar_id": None}, None, TODAY)
    assert limes["bought_on"] == TODAY.isoformat()
    assert bars.add_item(data, {"ingredient_id": "lime", "bar_id": None, "bought_on": None}, None, TODAY)["bought_on"] is None
    assert bars.add_item(data, {"ingredient_id": "lime", "bar_id": None, "status": "out"}, None, TODAY)["bought_on"] is None
    assert bars.add_item(data, {"ingredient_id": "gin", "bar_id": None}, None, TODAY)["bought_on"] is None
    bars.save_item(data, {"bought_on": _ago(30), "status": "out", "best_before": _ago(3)}, limes["id"], None)
    fresh.begin(data, limes["id"], TODAY)
    assert (limes["bought_on"], limes["status"], limes["best_before"]) == (TODAY.isoformat(), "have", None)


# --- What it says about a drink ------------------------------------------------------


def test_past_its_best_still_counts_with_a_flag(data) -> None:
    for one in ("gin", "campari", "orange"):
        _add(data, one)
    old = _add(data, "sweet_vermouth", opened_on=_ago(120))
    found = _at(data, "negroni.classic")
    assert (found["state"], found["past"]) == ("ready", [old["id"]])
    assert {"how": "there", "past": [old["id"]]} in found["lines"]
    # The one that isn't past its best goes first, and then there is nothing to say.
    newer = _add(data, "sweet_vermouth", opened_on=_ago(5))
    assert _at(data, "negroni.classic")["past"] == []
    version = recipes.version(data, "negroni.classic")
    assert newer["id"] in matching.poured_from(data, version["lines"], next(iter(data["bars"])), [None] * 3, today=TODAY)


def test_what_it_is_made_from_can_be_old_too(data) -> None:
    lemons = _add(data, "lemon", bought_on=_ago(60))
    assert _at(data, _drink(data, "lemon_juice"))["lines"] == [{"how": "made", "made": "lemon_juice", "past": [lemons["id"]]}]


# --- Use these first -------------------------------------------------------------------


def _first(data) -> dict[str, list[str]]:
    found = matching.matches(data, TODAY)["bars"][next(iter(data["bars"]))]["first"]
    return {one["item_id"]: [drink["drink_id"] for drink in one["drinks"]] for one in found}


def test_what_is_close_and_what_to_make_with_it(data) -> None:
    for one in ("gin", "campari", "orange", "bourbon"):
        _add(data, one)
    vermouth = _add(data, "sweet_vermouth", opened_on=_ago(55))
    lime = _add(data, "lime", bought_on=_ago(13))
    old = _add(data, "egg", bought_on=_ago(100))
    found = _first(data)
    assert list(found) == [lime["id"], vermouth["id"]] and old["id"] not in found  # the soonest first
    assert "negroni" in found[vermouth["id"]] and len(found[vermouth["id"]]) <= matching.FIRST_DRINKS

    # Left out, until it is bought or opened again.
    bars.save_item(data, {"not_first": True}, vermouth["id"], None)
    assert list(_first(data)) == [lime["id"]]
    bars.save_item(data, {"notes": "Nice"}, vermouth["id"], None)
    assert vermouth["not_first"]
    bars.save_item(data, {"opened_on": _ago(54)}, vermouth["id"], None)
    assert list(_first(data)) == [lime["id"], vermouth["id"]]


@pytest.mark.parametrize("how", ["open_spare", "status", "poured"])
def test_every_way_to_open_another_ends_the_dismissal(data, how: str) -> None:
    item = _add(data, "sweet_vermouth", opened_on=_ago(55), spares=1, size_ml=700, remaining_ml=50, not_first=True)
    if how == "open_spare":
        bars.open_spare(data, item["id"], TODAY)
    elif how == "status":
        bars.save_item(data, {"status": "out", "spares": 0}, item["id"], None)
        item["not_first"] = True
        bars.set_status(data, item["id"], "have", TODAY)
    else:
        amounts.take(item, 60, TODAY.isoformat())
    assert item["not_first"] is False


# --- Swaps --------------------------------------------------------------------------------


def _line(data, *asks: str) -> dict[str, Any]:
    return _at(data, _drink(data, *asks))


def test_only_a_swap_that_was_allowed(data) -> None:
    bourbon = _add(data, "bourbon")
    assert _line(data, "rye_whiskey")["state"] == "short"
    bars.set_swaps(data, "rye_whiskey", ["bourbon"])
    found = _line(data, "rye_whiskey")
    assert (found["state"], found["buy"], found["swaps"]) == ("swap", [], [{"for": "rye_whiskey", "use": "bourbon"}])
    assert found["lines"] == [{"how": "swap", "use": "bourbon", "item_id": bourbon["id"], "made": None, "fetch": []}]
    # It goes one way, and what is there itself goes first.
    bourbon["status"] = "out"
    _add(data, "rye_whiskey")
    assert _line(data, "bourbon")["state"] == "short"
    bourbon["status"] = "have"
    assert _line(data, "rye_whiskey")["state"] == "ready"


def test_a_swap_is_not_passed_on(data) -> None:
    _add(data, "scotch")
    bars.set_swaps(data, "rye_whiskey", ["bourbon"])
    bars.set_swaps(data, "bourbon", ["scotch"])
    assert (_line(data, "rye_whiskey")["state"], _line(data, "bourbon")["state"]) == ("short", "swap")


def test_a_stand_in_can_be_made(data) -> None:
    _add(data, "lime")
    bars.set_swaps(data, "lemon_juice", ["lime_juice"])
    assert _line(data, "lemon_juice")["lines"][0] | {"fetch": []} == {
        "how": "swap", "use": "lime_juice", "item_id": None, "made": "lime_juice", "fetch": [],
    }
    # Allowed for the juice, so not for the lemon in a garnish.
    assert _line(data, "lemon")["state"] == "short"


def test_a_swap_here_goes_before_fetching(data, home) -> None:
    other = bars.save_bar(data, {"name": "Cellar"}, None, None)["id"]
    bars.add_item(data, {"bar_id": other, "ingredient_id": "rye_whiskey"}, None)
    bars.set_swaps(data, "rye_whiskey", ["bourbon", "scotch"])
    assert _line(data, "rye_whiskey")["state"] == "fetch"
    _add(data, "scotch")
    assert _line(data, "rye_whiskey")["swaps"] == [{"for": "rye_whiskey", "use": "scotch"}]
    _add(data, "bourbon")  # the first on the list
    assert _line(data, "rye_whiskey")["swaps"] == [{"for": "rye_whiskey", "use": "bourbon"}]


def test_too_little_of_it_and_the_log(data, home) -> None:
    little = _add(data, "rye_whiskey", size_ml=700, remaining_ml=10)
    bourbon = _add(data, "bourbon", size_ml=700, remaining_ml=700)
    bars.set_swaps(data, "rye_whiskey", ["bourbon"])
    version = _drink(data, "rye_whiskey")
    assert _at(data, version)["state"] == "swap"
    lines = recipes.version(data, version)["lines"]
    assert matching.poured_from(data, lines, home, [30], today=TODAY) == [bourbon["id"]]
    # Corrected later, it was still poured from that.
    little["remaining_ml"] = 700
    assert matching.poured_from(data, lines, home, [30], [bourbon["id"]], TODAY) == [bourbon["id"]]


def test_buy_next_is_about_the_real_thing(data) -> None:
    for one in ("gin", "sweet_vermouth", "orange"):
        _add(data, one)
    bars.set_swaps(data, "campari", ["aperol"])
    found = {one["ingredient_id"]: one for one in matching.matches(data, TODAY)["buy_next"]}
    assert "negroni.classic" in found["campari"]["versions"]
    assert "negroni.classic" not in found.get("aperol", {"versions": []})["versions"]


def test_what_a_swap_may_be(data) -> None:
    with _refused("swap_itself"):
        bars.set_swaps(data, "gin", ["gin"])
    with _refused("not_found"):
        bars.set_swaps(data, "gin", ["nope"])
    own = bars.save_ingredient(data, {"name": "House amaro", "parent_id": None, "kind": "liqueur"}, None, None)["id"]
    bars.set_swaps(data, "campari", [own, "aperol", own])
    bars.set_swaps(data, own, ["campari"])
    assert bars.swaps_for(data, "campari") == [own, "aperol"]
    bars.delete_ingredient(data, own)
    assert bars.swaps_for(data, "campari") == ["aperol"]
    bars.set_swaps(data, "campari", [])
    assert not data["ingredient_overrides"]


# --- The "flavoured" switch ---------------------------------------------------------------------


def test_a_pepper_vodka_is_no_plain_vodka_when_the_user_says_so(data) -> None:
    own = bars.save_ingredient(data, {"name": "Pepper vodka", "parent_id": "vodka", "kind": None}, None, None)
    _add(data, own["id"])
    plain, pepper = _drink(data, "vodka"), _drink(data, own["id"])
    assert (own["flavoured"], _at(data, plain)["state"]) == (False, "ready")  # as before the switch came
    bars.save_ingredient(data, {"flavoured": True}, own["id"], None)
    assert (_at(data, plain)["state"], _at(data, pepper)["state"]) == ("short", "ready")
    # What is under it is flavoured too.
    kind = bars.save_ingredient(data, {"name": "Red pepper vodka", "parent_id": own["id"], "kind": None}, None, None)
    _add(data, kind["id"])
    assert (_at(data, plain)["state"], _at(data, pepper)["state"]) == ("short", "ready")
    # A swap says that it will do all the same.
    bars.set_swaps(data, "vodka", [own["id"]])
    assert _at(data, plain)["state"] == "swap"


def test_only_a_kind_of_something_is_flavoured(data) -> None:
    own = bars.save_ingredient(data, {"name": "Tea", "parent_id": None, "kind": "other", "flavoured": True}, None, None)
    assert own["flavoured"] is False


def test_a_pour_uses_the_day(data, home) -> None:
    """The log pours from what isn't past its best, as the recipe says."""
    _add(data, "gin")
    _add(data, "sweet_vermouth", opened_on="2020-01-01", size_ml=700, remaining_ml=700)
    good = _add(data, "sweet_vermouth", size_ml=700, remaining_ml=700)
    version = _drink(data, "gin", "sweet_vermouth")
    pour = pours.log(data, {"bar_id": home, "version_id": version}, "u", datetime.now(UTC))
    assert [one["item_id"] for one in pour["items_used"] if one["ml"]].count(good["id"]) == 1
