"""Preparing an evening (SPEC §7e): what is served, what to buy for it, and starting it."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant.components.todo import TodoItem, TodoItemStatus, TodoListEntityFeature
from homeassistant.core import Context
from homeassistant.util import dt as dt_util

from custom_components.swizzle import bars, batches, evenings, filed, menus, outgoing, planning, plans, recipes, shopping, stats, storage
from custom_components.swizzle.const import DOMAIN, STORAGE_KEY, STORAGE_MINOR_VERSION
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data, upgrade

from .test_shopping import Groceries, LIST, with_list

U = "u1"
NEGRONI, DAIQUIRI, TOM = "negroni.classic", "daiquiri.classic", "tom_collins.classic"
NOW = dt_util.utcnow()
SOON = (NOW + timedelta(days=3)).isoformat()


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


def _plan(data, bar_id, *entries, **values) -> dict[str, Any]:
    return plans.save(data, {"bar_id": bar_id, "starts_at": SOON, "guests": 8, "entries": list(entries), **values}, None, U)


def _buy(found) -> dict[str, dict[str, Any]]:
    return {one["ingredient_id"]: one for one in found["buy"]}


def _drink(data, *lines, **values) -> str:
    version = {"name": "First", "glass": "coupe", "method": "build", "lines": [{"unit": "ml", **one} for one in lines], **values}
    drink = recipes.add_drink(data, {"name": "Mine"}, version, U)
    return recipes.versions_of(data, drink["id"])[0]["id"]


# --- What to buy ----------------------------------------------------------------------------


def test_bottles_are_poured_one_after_the_other(data, home) -> None:
    gin = _drink(data, {"ingredient_id": "gin", "amount": 50})
    for _ in range(2):
        _add(data, home, "gin", size_ml=700, remaining_ml=200)
    assert planning.plan(data, [(gin, 8)], home)["buy"] == []
    [short] = planning.plan(data, [(gin, 24)], home)["buy"]
    assert (short["count"], short["size_ml"], short["left_ml"], short["versions"]) == (2, 700, 400, [gin])


def test_drinks_that_share_a_bottle_share_what_to_buy(data, home) -> None:
    any_gin = _drink(data, {"ingredient_id": "gin", "amount": 50})
    london = _drink(data, {"ingredient_id": "london_dry_gin", "amount": 50})
    [one] = planning.plan(data, [(any_gin, 7), (london, 7)], home)["buy"]
    assert (one["ingredient_id"], one["count"], one["size_ml"], one["versions"]) == ("london_dry_gin", 1, 700, [london, any_gin])
    # In the size the household had last.
    _add(data, home, "london_dry_gin", size_ml=350, remaining_ml=0, status="out")
    assert planning.plan(data, [(any_gin, 7), (london, 7)], home)["buy"][0]["count"] == 2


def test_what_is_at_another_bar_is_fetched(data, home) -> None:
    gin = _drink(data, {"ingredient_id": "gin", "amount": 50})
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    _add(data, home, "gin", size_ml=700, remaining_ml=100)
    there = _add(data, cart, "gin", size_ml=700, remaining_ml=400)
    found = planning.plan(data, [(gin, 10)], home)
    assert found["buy"] == []
    assert [one["item_id"] for one in found["needs"][0]["state"]["fetch"]] == [there["id"]]
    # The two together aren't enough.
    assert planning.plan(data, [(gin, 11)], home)["buy"][0]["left_ml"] == 500


def test_whole_fruit(data, home) -> None:
    sour = _drink(data, {"ingredient_id": "lime_juice", "amount": 25}, garnish=[{"ingredient_id": "lime", "amount": 1, "unit": "twist"}])
    found = planning.plan(data, [(sour, 8)], home)
    [limes] = found["buy"]
    # The peel is that of the same limes.
    assert (limes["ingredient_id"], limes["count"], limes["size_ml"], limes["ml"], limes["left_count"]) == ("lime", 8, None, None, None)
    # They are squeezed all the same.
    assert found["make"] == [{"ingredient_id": "lime_juice", "ml": 200}]
    item = _add(data, home, "lime", count=3)
    [limes] = planning.plan(data, [(sour, 8)], home)["buy"]
    assert (limes["count"], limes["left_count"]) == (5, 3)
    # Nobody has counted them: then they are taken to do.
    bars.save_item(data, {"count": None}, item["id"], U)
    found = planning.plan(data, [(sour, 8)], home)
    assert found["buy"] == [] and found["make"] == [{"ingredient_id": "lime_juice", "ml": 200}]
    # Juice from a bottle needs no limes.
    bars.delete_item(data, item["id"])
    _add(data, home, "lime_juice", size_ml=1000, remaining_ml=1000)
    [limes] = planning.plan(data, [(sour, 8)], home)["buy"]
    assert (limes["count"], limes["optional"]) == (2, True)


def test_fruit_at_another_bar(data, home) -> None:
    sour = _drink(data, {"ingredient_id": "lime_juice", "amount": 25})
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    _add(data, home, "lime", count=2)
    _add(data, cart, "lime", count=4)
    found = planning.plan(data, [(sour, 5)], home)
    assert found["buy"] == [] and found["needs"][0]["state"]["how"] == "fetch"
    assert _buy(planning.plan(data, [(sour, 8)], home))["lime"]["count"] == 2


def test_garnish_and_ice_are_not_forgotten(data, home) -> None:
    found = planning.plan(data, [("mojito.classic", 8)], home)
    buy = _buy(found)
    assert buy["mint"]["units"] and buy["mint"]["count"] is None
    assert found["ice_g"] >= 8 * 150
    assert (buy["ice"]["maybe"], buy["ice"]["grams"]) == (True, found["ice_g"])
    assert "ice" not in _buy(planning.plan(data, [(NEGRONI, 2)], home))
    _add(data, home, "ice", status="out")
    out = _buy(planning.plan(data, [(NEGRONI, 2)], home))["ice"]
    assert (out["maybe"], out["grams"]) == (False, 300)


def test_a_bottle_mixed_ahead_counts(data, home) -> None:
    for one in ("gin", "campari", "sweet_vermouth"):
        _add(data, home, one, size_ml=700, remaining_ml=700)
    batch = batches.make(data, NEGRONI, home, 6, "ice", 0.1, [], U, dt_util.now())
    before = {one["ingredient_id"]: one["ml"] for one in planning.plan(data, [(NEGRONI, 8)], home)["needs"]}
    found = planning.plan(data, [(NEGRONI, 8)], home)
    assert found["bottled"] == [{"batch_id": batch["id"], "version_id": NEGRONI, "servings": 6}]
    each = recipes.version(data, NEGRONI)["lines"][0]
    assert before["gin"] == 2 * each["amount"] * {"ml": 1, "cl": 10}[each["unit"]]
    # All of them from the bottle: only the ice and the garnish are left to think of.
    needs = planning.plan(data, [(NEGRONI, 6)], home)["needs"]
    assert {one["ingredient_id"] for one in needs} == {"orange", "ice"}


def test_beer_wine_and_soft_drinks(data, home) -> None:
    beer = _add(data, home, "lager", size_ml=330, count=4)
    wine = _add(data, home, "red_wine", size_ml=750, remaining_ml=750)
    _add(data, home, "tonic_water", size_ml=200, count=2)
    served = [("item_id", beer["id"], 10), ("item_id", wine["id"], 8), ("ingredient_id", "cola", 6), ("ingredient_id", "water", 8)]
    buy = _buy(planning.plan(data, [], home, served=served))
    assert (buy["lager"]["item_id"], buy["lager"]["count"], buy["lager"]["size_ml"]) == (beer["id"], 6, 330)
    assert (buy["red_wine"]["count"], buy["red_wine"]["left_ml"]) == (1, 750)
    assert buy["cola"]["count"] == 6 and "water" not in buy
    # Drunk as it is and mixed with gin, from the same bottles.
    long = _drink(data, {"ingredient_id": "tonic_water", "amount": 100})
    [tonic] = planning.plan(data, [(long, 3)], home, served=[("ingredient_id", "tonic_water", 1)])["buy"]
    assert tonic["count"] == 1


def test_what_runs_low_and_what_can_be_done_ahead(data, home) -> None:
    for one in ("campari", "sweet_vermouth"):
        _add(data, home, one)
    _add(data, home, "gin", status="low")
    found = planning.plan(data, [(NEGRONI, 8)], home)
    assert _buy(found)["gin"]["maybe"] and found["ahead"] == [{"version_id": NEGRONI, "servings": 8}]
    assert planning.plan(data, [(NEGRONI, 3)], home)["ahead"] == []


def test_a_swap_will_do_when_there_is_enough_of_it(data, home) -> None:
    rye = _drink(data, {"ingredient_id": "rye_whiskey", "amount": 50})
    _add(data, home, "bourbon", size_ml=700, remaining_ml=300)
    bars.set_swaps(data, "rye_whiskey", ["bourbon"])
    found = planning.plan(data, [(rye, 6)], home)
    assert found["buy"] == [] and found["needs"][0]["state"]["use"] == "bourbon"
    assert _buy(planning.plan(data, [(rye, 7)], home))["rye_whiskey"]["count"] == 1


def test_what_will_be_past_its_best_by_then(data, home) -> None:
    sour = _drink(data, {"ingredient_id": "lime_juice", "amount": 25})
    _add(data, home, "lime", bought_on=date.today().isoformat())
    near, far = (planning.plan(data, [(sour, 2)], home, date.today() + timedelta(days=n))["needs"][0]["past"] for n in (0, 40))
    assert (near, far) == (False, True)


def test_planning_changes_nothing(data, home) -> None:
    _add(data, home, "gin", size_ml=700, remaining_ml=100)
    batches_before = str(data)
    planning.plan(data, [(NEGRONI, 8), (DAIQUIRI, 8), (TOM, 8)], home, served=[("ingredient_id", "lager", 8)])
    assert str(data) == batches_before


# --- Preparing one -----------------------------------------------------------------------------


def test_what_is_kept(data, home) -> None:
    plan = _plan(data, home, {"version_id": NEGRONI}, {"ingredient_id": "lager", "count": 12}, {"version_id": NEGRONI, "count": 2}, {"ingredient_id": "water", "on_menu": False})
    assert [(one["version_id"] or one["ingredient_id"], one["count"], one["on_menu"]) for one in plan["entries"]] == [
        (NEGRONI, None, True), ("lager", 12, True), ("water", None, False),
    ]
    assert plans.wanted(plan) == ([(NEGRONI, 8)], [("ingredient_id", "lager", 12), ("ingredient_id", "water", 8)])
    plans.save(data, {"guests": 4}, plan["id"], U)
    assert plans.wanted(plan)[0] == [(NEGRONI, 4)]
    for entry in ({}, {"ingredient_id": "gin"}, {"version_id": "nope"}, {"version_id": NEGRONI, "ingredient_id": "lager"}):
        with _refused("not_found"):
            _plan(data, home, entry)
    with _refused("not_found"):
        plans.save(data, {"bar_id": home}, None, U)


def test_it_is_no_evening(data, home) -> None:
    _plan(data, home, {"version_id": NEGRONI}, starts_at=NOW.isoformat())
    assert evenings.at(data, home, NOW.isoformat()) is None
    assert data["evenings"] == {} and not evenings.close(data, NOW + timedelta(days=9))
    assert stats.years(data, datetime(2030, 1, 1, tzinfo=NOW.tzinfo)) == []


def test_starting_it(data, home) -> None:
    beer = _add(data, home, "lager", label="Fog")
    plan = _plan(
        data, home, {"version_id": NEGRONI}, {"ingredient_id": "beer"}, {"ingredient_id": "red_wine"}, {"version_id": "bellini.classic", "on_menu": False},
        name="New Year", notes="Ice!",
    )
    evening = plans.start(data, plan["id"], None, U, NOW)
    assert evenings.is_on(evening, NOW) and data["plans"] == {}
    assert (evening["name"], evening["notes"], evening["bar_id"]) == ("New Year", "Ice!", home)
    menu = data["menus"][evening["menu_id"]]
    assert (menu["name"], menu["entries"]) == ("New Year", [menus.entry("version_id", NEGRONI), menus.entry("item_id", beer["id"])])
    # What there is none of isn't on the menu, and what only the host serves isn't either.
    assert evening["serves"] == [menus.entry("ingredient_id", "red_wine"), menus.entry("version_id", "bellini.classic")]


def test_a_saved_menu_that_has_just_that_is_used(data, home) -> None:
    menu = menus.save(data, {"name": "Summer", "entries": [{"version_id": NEGRONI}]}, None, U)
    plan = _plan(data, home, {"version_id": NEGRONI, "count": 20})
    assert plans.start(data, plan["id"], "31 Dec", U, NOW)["menu_id"] == menu["id"] and len(data["menus"]) == 1


def test_it_does_not_start_while_one_is_on(data, home) -> None:
    evenings.save(data, {"bar_id": home}, None, U, NOW)
    plan = _plan(data, home, {"version_id": NEGRONI})
    with _refused("evening_on"):
        plans.start(data, plan["id"], None, U, NOW)
    assert list(data["plans"]) == [plan["id"]] and data["menus"] == {} and len(data["evenings"]) == 1


def test_what_is_deleted_leaves_it(data, home) -> None:
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    own = _drink(data, {"ingredient_id": "gin", "amount": 50})
    mine = bars.save_ingredient(data, {"name": "Cider of ours", "parent_id": "cider", "kind": "beer_cider"}, None, U)
    beer = _add(data, home, "lager")
    plan = _plan(data, cart, {"version_id": own}, {"item_id": beer["id"]}, {"ingredient_id": mine["id"]}, {"version_id": NEGRONI, "count": 3})
    recipes.delete_drink(data, data["versions"][own]["drink_id"])
    bars.delete_item(data, beer["id"])
    bars.delete_ingredient(data, mine["id"])
    bars.delete_bar(data, cart)
    assert [(one["version_id"], one["count"]) for one in plan["entries"]] == [(NEGRONI, 3)]
    assert (plan["bar_id"], plan["gone"]) == (None, {"bar": "Cart"})
    with _refused("not_found"):
        plans.start(data, plan["id"], None, U, NOW)
    assert plans.save(data, {"bar_id": home}, plan["id"], U)["gone"] is None


# --- Stored, and in a backup ---------------------------------------------------------------------


def _old(data) -> dict[str, Any]:
    old = {name: part for name, part in data.items() if name != "plans"}
    old["evenings"] = {one: {k: v for k, v in evening.items() if k != "serves"} for one, evening in data["evenings"].items()}
    return old


@pytest.mark.parametrize("minor", [14, 16, 17])
def test_the_store_in_whatever_order(data, home, minor) -> None:
    evenings.save(data, {"bar_id": home}, None, U, NOW)
    assert upgrade(_old(data), minor) == data


@pytest.mark.parametrize("minor", [14, STORAGE_MINOR_VERSION, 17])
async def test_a_store_that_is_ahead_gets_it_too(hass, hass_storage, monkeypatch, data, home, minor) -> None:
    """As when 17 reached a home before 15 did: then Home Assistant sees nothing to upgrade."""
    monkeypatch.setattr(storage, "STORAGE_MINOR_VERSION", max(minor, STORAGE_MINOR_VERSION))
    evenings.save(data, {"bar_id": home}, None, U, NOW)
    hass_storage[STORAGE_KEY] = {"version": 1, "minor_version": minor, "key": STORAGE_KEY, "data": _old(data)}
    entry = MockConfigEntry(domain=DOMAIN, title="Swizzle", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    now = entry.runtime_data.store.data
    assert now["plans"] == {} and [one["serves"] for one in now["evenings"].values()] == [[]]
    assert "plans" in hass_storage[STORAGE_KEY]["data"]


# --- Through the panel -------------------------------------------------------------------------------


async def test_through_the_panel(hass, hass_ws_client, hass_admin_user, loaded_entry) -> None:
    store = loaded_entry.runtime_data.store
    client = await hass_ws_client(hass)
    bar = next(iter(store.data["bars"]))

    async def send(command: str, **values: Any) -> Any:
        await client.send_json_auto_id({"type": f"swizzle/{command}", **values})
        reply = await client.receive_json()
        return reply["result"] if reply["success"] else reply["error"].get("translation_key") or reply["error"]["code"]

    plan = await send("plan/save", bar_id=bar, starts_at=SOON, guests=8, entries=[{"version_id": NEGRONI}, {"ingredient_id": "lager", "count": 12}])
    assert await send("plan/save", plan_id=plan["id"], guests=0) == "invalid_format"
    found = await send("plan/needs", plan_id=plan["id"])
    assert {"gin", "campari", "sweet_vermouth", "lager"} <= _buy(found).keys()
    data = await send("data")
    assert [one["id"] for one in data["plans"]] == [plan["id"]] and data["evenings"] == []

    # It is in the full backup, and comes back from it.
    back, _ = filed.backup(outgoing.backup({**store.data, "settings": store.settings}, {}, "0", NOW))
    assert back["plans"] == store.data["plans"]

    evening = await send("plan/start", plan_id=plan["id"], menu_name="31 Dec")
    assert store.data["menus"][evening["menu_id"]]["name"] == "31 Dec"
    other = await send("plan/save", bar_id=bar, starts_at=SOON)
    assert await send("plan/start", plan_id=other["id"]) == "evening_on"
    assert await send("plan/delete", plan_id=other["id"]) is None and store.data["plans"] == {}

    # A read-only user sees them and changes nothing.
    store.data["settings"]["read_only_users"] = [hass_admin_user.id]
    hass_admin_user.groups = []
    assert await send("plan/save", bar_id=bar, starts_at=SOON) == "read_only"
    assert await send("plan/needs", plan_id="nope") == "not_found"


class Described(Groceries):
    """A list whose entries can have a description."""

    async def async_create_todo_item(self, item: TodoItem) -> None:
        self._attr_todo_items = [*self._attr_todo_items, TodoItem(item.summary, str(len(self._attr_todo_items)), TodoItemStatus.NEEDS_ACTION, description=item.description)]
        self.async_write_ha_state()


async def test_how_much_is_said_on_the_list(hass, loaded_entry) -> None:
    store = loaded_entry.runtime_data.store
    store.data["settings"]["shopping_list"] = LIST
    plain = await with_list(hass, Groceries())
    done = await shopping.async_add_things(store, [], ["lime", "gin", "mint"], Context(), amounts={"lime": "8", "gin": "2 × 700 ml"})
    assert plain.texts == ["Limes (8)", "Gin (2 × 700 ml)", "Mint"] and done["added"] == ["Limes", "Gin", "Mint"]
    assert (await shopping.async_add_things(store, [], ["lime"], Context(), amounts={"lime": "5"}))["already"] == ["Limes"]
    assert (await shopping.async_add_things(store, [], ["lime"], Context()))["already"] == ["Limes"]


async def test_how_much_goes_in_the_description(hass, loaded_entry) -> None:
    store = loaded_entry.runtime_data.store
    store.data["settings"]["shopping_list"] = LIST
    features = TodoListEntityFeature.CREATE_TODO_ITEM | TodoListEntityFeature.SET_DESCRIPTION_ON_ITEM
    described = await with_list(hass, Described(features))
    await shopping.async_add_things(store, [], ["lime", "mint"], Context(), amounts={"lime": "8"})
    assert [(one.summary, one.description) for one in described.todo_items] == [("Limes", "8"), ("Mint", None)]
