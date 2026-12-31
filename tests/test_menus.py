"""Menus (SPEC §4, Menu), what guests are shown of them (§7b), and what they take for so many guests (§7)."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

import pytest

from homeassistant.util import dt as dt_util

from custom_components.swizzle import bars, catalog, evenings, matching, menus, planning, pours, recipes
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data

U = "u1"
NEGRONI, DAIQUIRI = "negroni.classic", "daiquiri.classic"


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


def _add(data, bar_id, ingredient_id, **values) -> dict[str, Any]:
    return bars.add_item(data, {"bar_id": bar_id, "ingredient_id": ingredient_id, **values}, U)


def _menu(data, *entries: dict[str, str], **values) -> dict[str, Any]:
    return menus.save(data, {"name": "Summer", "entries": list(entries), **values}, None, U)


def _ids(menu) -> list[str]:
    return [next(value for value in one.values() if value) for one in menu["entries"]]


def _own(data, **values) -> dict[str, Any]:
    line = {"ingredient_id": "gin", "amount": 4, "unit": "cl"}
    version = {"name": "First", "glass": "coupe", "lines": [line]}
    return recipes.add_drink(data, {"name": "Mine", **values}, version, U)


def test_a_menu_has_everything_once_and_in_order(data, home) -> None:
    beer = _add(data, home, "lager")
    menu = _menu(data, {"item_id": beer["id"]}, {"version_id": NEGRONI}, {"ingredient_id": "water"}, {"version_id": NEGRONI})
    assert _ids(menu) == [beer["id"], NEGRONI, "water"]
    assert all(set(one) == set(menus.KEYS) for one in menu["entries"])
    assert (menu["only_makeable"], menu["notes"], menu["created_by"]) == (False, None, U)
    menus.save(data, {"notes": "For June"}, menu["id"], U)
    assert (menu["name"], menu["notes"], len(menu["entries"])) == ("Summer", "For June", 3)


@pytest.mark.parametrize(
    "entry", [{}, {"version_id": "nope"}, {"item_id": "nope"}, {"ingredient_id": "gin"}, {"version_id": NEGRONI, "ingredient_id": "water"}]
)
def test_what_cannot_be_on_a_menu(data, entry) -> None:
    with _refused("not_found"):
        _menu(data, entry)
    assert data["menus"] == {}


def test_a_menu_needs_a_name(data) -> None:
    with _refused("name_missing"):
        menus.save(data, {}, None, U)
    menu = _menu(data)
    with _refused("name_missing"):
        menus.save(data, {"name": None}, menu["id"], U)
    assert menu["name"] == "Summer"


def test_the_house_version_takes_the_place_of_one_that_goes(data) -> None:
    line = {"ingredient_id": "gin", "amount": 4, "unit": "cl"}
    mine = recipes.add_version(data, "negroni", {"name": "Mine", "glass": "rocks", "lines": [line]}, U)
    alone, both = _menu(data, {"version_id": mine["id"]}), _menu(data, {"version_id": NEGRONI}, {"version_id": mine["id"]})
    recipes.set_house_version(data, mine["id"])
    recipes.delete_version(data, mine["id"])
    assert _ids(alone) == _ids(both) == [NEGRONI]


def test_what_is_deleted_leaves_the_menu(data, home) -> None:
    drink, beer = _own(data), _add(data, home, "lager")
    version = recipes.versions_of(data, drink["id"])[0]
    menu = _menu(data, {"version_id": version["id"]}, {"item_id": beer["id"]}, {"version_id": NEGRONI})
    recipes.delete_drink(data, drink["id"])
    assert _ids(menu) == [beer["id"], NEGRONI]
    bars.delete_item(data, beer["id"])
    assert _ids(menu) == [NEGRONI]


def test_a_bottle_that_is_merged_is_the_other_one(data, home) -> None:
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    here, there = _add(data, home, "lager", label="Pils", count=2), _add(data, cart, "lager", label="Pils", count=3)
    one, both = _menu(data, {"item_id": here["id"]}), _menu(data, {"item_id": here["id"]}, {"item_id": there["id"]})
    bars.move_item(data, here["id"], cart, None, U)
    assert _ids(one) == _ids(both) == [there["id"]]


def test_a_saved_bottle_stays_saved_when_it_is_moved(data, home) -> None:
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    good = _add(data, home, "scotch", label="Good", spares=2, off_menu=True)
    assert bars.move_item(data, good["id"], cart, 1, U)["off_menu"]
    there = _add(data, cart, "red_wine", label="Best", count=1)
    bars.move_item(data, _add(data, home, "red_wine", label="Best", count=1, off_menu=True)["id"], cart, None, U)
    assert there["off_menu"]


def test_a_menu_that_goes_leaves_its_name(data, home) -> None:
    menu = _menu(data)
    evening = evenings.save(data, {"bar_id": home, "menu_id": menu["id"]}, None, U, dt_util.utcnow())
    menus.delete(data, menu["id"])
    assert (evening["menu_id"], evening["gone"], data["menus"]) == (None, {"menu": "Summer"}, {})


# --- What guests are shown -----------------------------------------------------------------


def _shown(data, bar_id, menu_id=None) -> list[tuple[str, str | None, bool]]:
    found = menus.shown(data, matching.matches(data), bar_id, menu_id)
    return [(one["group"], one["version_id"] or one["item_id"], one["can"]) for one in found]


@pytest.fixture
def stocked(data, home) -> dict[str, dict[str, Any]]:
    return {one: _add(data, home, one) for one in ("gin", "campari", "sweet_vermouth", "lager", "red_wine", "cola")}


def test_whatever_can_be_made(data, home, stocked) -> None:
    found = _shown(data, home)
    drinks = {what for group, what, _ in found if group == "drink"}
    ready = matching.matches(data)["bars"][home]["versions"]
    assert NEGRONI in drinks and all(ready[one]["state"] in ("ready", "swap") for one in drinks)
    served = [(group, what) for group, what, _ in found[len(drinks):]]
    wines = {stocked[one]["id"] for one in ("red_wine", "sweet_vermouth")}
    assert served[0] == ("beer", stocked["lager"]["id"]) and {what for group, what in served if group == "wine"} == wines
    assert [what for group, what in served if group == "soft"] == [stocked["cola"]["id"], None]
    assert found[-1] == ("soft", None, True)  # tap water is last
    bars.set_status(data, stocked["campari"]["id"], "out", dt_util.now().date())
    assert NEGRONI not in {what for _, what, _ in _shown(data, home)}


def test_what_is_kept_off_the_menu_is_nowhere_guests_look(data, home, stocked) -> None:
    menu = _menu(data, {"version_id": NEGRONI}, {"item_id": stocked["lager"]["id"]})
    assert len(_shown(data, home, menu["id"])) == 2
    menus.set_off_menu(data, "negroni", True)
    bars.save_item(data, {"off_menu": True}, stocked["lager"]["id"], U)
    assert data["drink_overrides"]["negroni"] == {"id": "negroni", "off_menu": True}
    assert _shown(data, home, menu["id"]) == []
    assert not {NEGRONI, stocked["lager"]["id"]} & {what for _, what, _ in _shown(data, home)}
    menus.set_off_menu(data, "negroni", False)
    assert "negroni" not in data["drink_overrides"]
    drink = _own(data)
    assert menus.set_off_menu(data, drink["id"], True)["off_menu"] and menus.off_menu(data, "drink", drink["id"])


def test_a_hidden_drink_is_not_offered_but_can_be_on_a_menu(data, home, stocked) -> None:
    recipes.hide_drink(data, "negroni", True)
    assert NEGRONI not in {what for _, what, _ in _shown(data, home)}
    assert _shown(data, home, _menu(data, {"version_id": NEGRONI})["id"]) == [("drink", NEGRONI, True)]


def test_a_saved_menu_says_what_cannot_be_made(data, home, stocked) -> None:
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    far = _add(data, cart, "lemon_juice")
    entries = [{"ingredient_id": "water"}, {"item_id": stocked["lager"]["id"]}, {"version_id": DAIQUIRI}, {"version_id": NEGRONI}]
    menu = _menu(data, *entries)
    lager = stocked["lager"]["id"]
    # Drinks first, in the menu's order; then what is served as it is.
    assert _shown(data, home, menu["id"]) == [
        ("drink", DAIQUIRI, False), ("drink", NEGRONI, True), ("beer", lager, True), ("soft", None, True)
    ]
    bars.set_status(data, lager, "out", dt_util.now().date())
    assert ("beer", lager, False) in _shown(data, home, menu["id"])
    # The same beer at another bar in use will do, and so will a bottle that has to be fetched.
    _add(data, cart, "lager")
    assert ("beer", lager, True) in _shown(data, home, menu["id"])
    bars.move_item(data, stocked["gin"]["id"], cart, None, U)
    assert ("drink", NEGRONI, True) in _shown(data, home, menu["id"]) and far
    bars.put_away(data, cart, True)
    assert ("drink", NEGRONI, False) in _shown(data, home, menu["id"])


def test_a_bar_or_a_menu_that_is_gone_shows_nothing(data, home, stocked) -> None:
    assert _shown(data, "gone") == _shown(data, home, "gone") == []
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    bars.put_away(data, cart, True)
    assert _shown(data, cart) == []


# --- For so many guests ----------------------------------------------------------------------


def _plan(data, bar_id, **wanted: int) -> dict[str, dict[str, Any]]:
    given = [(f"{one}.classic", count) for one, count in wanted.items()]
    return {one["ingredient_id"]: one for one in planning.plan(data, given, bar_id)["needs"]}


def test_what_a_menu_takes_is_added_up(data, home) -> None:
    gin = _add(data, home, "gin", size_ml=700, remaining_ml=200)
    _add(data, home, "campari")
    def ml(version_id: str, ingredient_id: str) -> float:
        line = next(one for one in catalog.VERSIONS[version_id]["lines"] if one["ingredient_id"] == ingredient_id)
        return line["amount"] * {"ml": 1, "cl": 10}[line["unit"]]

    each = ml(NEGRONI, "campari")
    found = _plan(data, home, negroni=4)
    assert found["campari"]["ml"] == 4 * each and found["campari"]["state"] is None
    assert found["gin"]["state"] is None
    assert found["sweet_vermouth"]["state"] == {"how": "missing", "buy": "sweet_vermouth"}
    assert found["ice"]["state"] is None and found["ice"]["ml"] is None
    # Enough for four, not for ten.
    found = _plan(data, home, negroni=10)
    assert found["gin"]["state"] == {"how": "not_enough", "item_id": gin["id"], "left": 200, "buy": "gin"}


def test_two_drinks_share_a_bottle(data, home) -> None:
    for one in ("campari", "sweet_vermouth", "lemon_juice", "simple_syrup", "soda_water"):
        _add(data, home, one)
    _add(data, home, "gin", size_ml=700, remaining_ml=100)
    alone = [planning.plan(data, [(one, 2)], home)["needs"] for one in (NEGRONI, "tom_collins.classic")]
    assert not any(one["state"] for plan in alone for one in plan if one["ingredient_id"] in ("gin", "old_tom_gin"))
    together = planning.plan(data, [(NEGRONI, 2), ("tom_collins.classic", 2)], home)["needs"]
    assert [one["state"]["how"] for one in together if one["state"] and "gin" in one["ingredient_id"]] == ["not_enough"]


def test_a_bowl_counts_as_what_it_serves(data, home) -> None:
    line = {"ingredient_id": "rum", "amount": 80, "unit": "cl"}
    twist = {"ingredient_id": "orange", "amount": 4, "unit": "slice"}
    punch = {"name": "First", "glass": "punch_cup" if "punch_cup" in catalog.GLASS_IDS else "rocks", "serves": 8, "lines": [line], "garnish": [twist]}
    drink = recipes.add_drink(data, {"name": "Punch"}, punch, U)
    version = recipes.versions_of(data, drink["id"])[0]
    found = {one["ingredient_id"]: one for one in planning.plan(data, [(version["id"], 12)], home)["needs"]}
    assert (found["rum"]["ml"], found["orange"]["units"], found["orange"]["optional"]) == (1200, {"slice": 6}, True)


# --- Evenings ----------------------------------------------------------------------------------


def _at(hours: float) -> str:
    return (NOW + timedelta(hours=hours)).isoformat()


NOW = dt_util.parse_datetime("2026-12-30T20:00:00+00:00")


def _log(data, bar_id, when: float) -> dict[str, Any]:
    return pours.log(data, {"bar_id": bar_id, "version_id": NEGRONI, "made_on": _at(when)}, U, NOW)


def _evening(data, bar_id, start: float | None = None, end: float | None = None, **values) -> dict[str, Any]:
    times = {key: _at(at) for key, at in (("started_at", start), ("ended_at", end)) if at is not None}
    return evenings.save(data, {"bar_id": bar_id, **times, **values}, None, U, NOW)


def test_pours_join_the_evening_at_their_bar(data, home) -> None:
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    before = _log(data, home, -2)
    evening = _evening(data, home, -1)
    during, other = _log(data, home, -0.5), _log(data, cart, -0.5)
    assert [one["evening_id"] for one in (before, during, other)] == [None, evening["id"], None]
    # Corrected, a pour goes where it belongs.
    pours.save(data, before["id"], {"made_on": _at(-0.9)}, NOW)
    pours.save(data, during["id"], {"bar_id": cart}, NOW)
    assert (before["evening_id"], during["evening_id"]) == (evening["id"], None)
    # And so it does when the evening is.
    pours.save(data, before["id"], {"made_on": _at(-2)}, NOW)
    assert before["evening_id"] is None
    evenings.save(data, {"started_at": _at(-3)}, evening["id"], U, NOW)
    assert before["evening_id"] == evening["id"]
    evenings.end(data, evening["id"], NOW)
    assert evening["ended_at"] == NOW.isoformat() and not evenings.is_on(evening, NOW)
    assert _log(data, home, 0)["evening_id"] is None
    # What was forgotten joins it the day after.
    assert _log(data, home, -0.1)["evening_id"] == evening["id"]
    evenings.delete(data, evening["id"])
    assert before["evening_id"] is None and before["id"] in data["pours"]


def test_one_at_a_time_at_a_bar(data, home) -> None:
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    evening = _evening(data, home, -1)
    _evening(data, cart, -1)
    with _refused("evening_on"):
        _evening(data, home)
    evenings.end(data, evening["id"], NOW)
    with _refused("evening_overlaps"):
        _evening(data, home, -5, -0.5)
    was = _evening(data, home, -5, -1)  # up to when the other began
    with _refused("evening_overlaps"):
        evenings.save(data, {"ended_at": _at(-0.5)}, was["id"], U, NOW)
    assert was["ended_at"] == _at(-1)


@pytest.mark.parametrize(
    ("times", "key"), [({"start": 1}, "in_the_future"), ({"start": -1, "end": 1}, "in_the_future"), ({"start": -1, "end": -2}, "evening_backwards")]
)
def test_times_that_cannot_be(data, home, times, key) -> None:
    with _refused(key):
        _evening(data, home, **times)
    assert data["evenings"] == {}


def test_one_that_nobody_ends_is_over_after_a_day(data, home) -> None:
    evening = _evening(data, home, -23)
    assert not evenings.close(data, NOW) and evenings.is_on(evening, NOW)
    later = NOW + timedelta(hours=2)
    assert not evenings.is_on(evening, later)
    pour = pours.log(data, {"bar_id": home, "version_id": NEGRONI}, U, later)
    assert pour["evening_id"] is None
    assert evenings.close(data, later) and not evenings.close(data, later)
    assert evening["ended_at"] == _at(1)


def test_a_new_one_closes_the_one_that_was_forgotten(data, home) -> None:
    old = _evening(data, home, -23)
    later = NOW + timedelta(hours=5)
    new = evenings.save(data, {"bar_id": home}, None, U, later)
    assert old["ended_at"] == _at(1) and evenings.is_on(new, later)


def test_the_bar_of_an_evening_can_go(data, home) -> None:
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    evening = _evening(data, cart, -2)
    pour = _log(data, cart, -1)
    bars.delete_bar(data, cart)
    assert (evening["bar_id"], evening["gone"], pour["evening_id"]) == (None, {"bar": "Cart"}, evening["id"])
    # Its name can still be put right, and its pours stay in it.
    evenings.save(data, {"name": "New Year"}, evening["id"], U, NOW)
    assert (evening["name"], pour["evening_id"]) == ("New Year", evening["id"])
    evenings.save(data, {"bar_id": home}, evening["id"], U, NOW)
    assert evening["gone"] is None and pour["evening_id"] == evening["id"]


def test_a_menu_can_belong_to_a_bar(data, home) -> None:
    menu = _menu(data)
    assert menu["bar_id"] is None  # any bar, unless somebody says which
    assert menus.save(data, {"bar_id": home}, menu["id"], U)["bar_id"] == home
    assert menus.save(data, {"name": "Winter"}, menu["id"], U)["bar_id"] == home
    with _refused("not_found"):
        menus.save(data, {"bar_id": "nope"}, menu["id"], U)
    assert menus.save(data, {"bar_id": None}, menu["id"], U)["bar_id"] is None


def test_a_menu_stays_when_its_bar_goes(data, home) -> None:
    """Put away it still says which, for when the bar comes back. Deleted, it is for any bar."""
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    menu, other = _menu(data), _menu(data)
    menus.save(data, {"bar_id": cart}, menu["id"], U)
    menus.save(data, {"bar_id": home}, other["id"], U)
    bars.put_away(data, cart, True)
    assert menu["bar_id"] == cart
    bars.delete_bar(data, cart)
    assert (menu["bar_id"], other["bar_id"]) == (None, home)


# --- Through the panel's commands ---------------------------------------------------------------


async def test_menus_and_evenings_through_the_panel(hass, hass_ws_client, hass_admin_user, loaded_entry) -> None:
    store = loaded_entry.runtime_data.store
    client = await hass_ws_client(hass)

    async def send(command: str, **values: Any) -> Any:
        await client.send_json_auto_id({"type": f"swizzle/{command}", **values})
        reply = await client.receive_json()
        return reply["result"] if reply["success"] else reply["error"].get("translation_key") or reply["error"]["code"]

    bar = next(iter(store.data["bars"]))
    menu = await send("menu/save", name=" Summer ", bar_id=bar, entries=[{"version_id": NEGRONI}, {"ingredient_id": "water"}])
    assert (menu["name"], menu["bar_id"], _ids(menu)) == ("Summer", bar, [NEGRONI, "water"])
    assert await send("menu/save", name="A", bar_id="nope") == "not_found"
    assert await send("menu/save", name="A", entries=[{"version_id": 5}]) == "invalid_format"
    plan = await send("menu/plan", bar_id=bar, drinks=[{"version_id": NEGRONI, "servings": 8}])
    assert {one["ingredient_id"] for one in plan["needs"]} >= {"gin", "campari", "sweet_vermouth", "ice"}
    assert await send("menu/plan", bar_id=bar, drinks=[{"version_id": "nope", "servings": 8}]) == "not_found"
    evening = await send("evening/save", bar_id=bar, menu_id=menu["id"])
    assert await send("evening/save", bar_id=bar) == "evening_on"
    pour = await send("pour/log", bar_id=bar, version_id=NEGRONI)
    assert pour["evening_id"] == evening["id"]
    assert (await send("evening/end", evening_id=evening["id"]))["ended_at"]
    assert (await send("drink/off_menu", drink_id="negroni", off=True))["off_menu"]
    data = await send("data")
    assert [one["id"] for one in data["menus"]] == [menu["id"]] and [one["id"] for one in data["evenings"]] == [evening["id"]]
    assert "guest_pages" not in data and "guest_remote" not in data["settings"]
    assert data["people"] == {hass_admin_user.id: hass_admin_user.name}
    await send("menu/delete", menu_id=menu["id"])
    await send("evening/delete", evening_id=evening["id"])
    assert (store.data["menus"], store.data["evenings"], store.data["pours"][pour["id"]]["evening_id"]) == ({}, {}, None)
