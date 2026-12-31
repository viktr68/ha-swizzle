"""Ticked off means bought (SPEC §8a): what becomes of what Swizzle put on the to-do list."""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from homeassistant.components.todo import TodoItem, TodoItemStatus, TodoListEntityFeature
from homeassistant.core import Context, HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.swizzle import bars, bought, shopping
from custom_components.swizzle.const import DOMAIN

from .test_shopping import LIST, Groceries, _item, _send, with_list

DAY = "2026-06-14"
WAITS, TICKED = TodoItemStatus.NEEDS_ACTION, TodoItemStatus.COMPLETED


class ShoppingList(Groceries):
    """One that somebody else can change too."""

    numbered = True

    async def async_create_todo_item(self, item: TodoItem) -> None:
        await super().async_create_todo_item(item)
        if not self.numbered:
            self._attr_todo_items[-1].uid = None

    def change(self, text: str, **values: Any) -> None:
        self._attr_todo_items = [
            TodoItem(**{"summary": one.summary, "uid": one.uid, "status": one.status, **(values if one.summary == text else {})})
            for one in self._attr_todo_items
        ]

    def type(self, text: str) -> None:
        """By hand."""
        self._attr_todo_items = [*self._attr_todo_items, TodoItem(text, f"typed-{text}", WAITS)]

    def remove(self, text: str) -> None:
        self._attr_todo_items = [one for one in self._attr_todo_items if one.summary != text]


@pytest.fixture
def store(loaded_entry, freezer) -> Any:
    """The clock stands still, and is moved by hand."""
    return loaded_entry.runtime_data.store


@pytest.fixture
async def groceries(hass: HomeAssistant, store) -> ShoppingList:
    entity = await with_list(hass, ShoppingList())
    store.data["settings"]["shopping_list"] = LIST
    store.async_changed()
    await hass.async_block_till_done()
    return entity


@pytest.fixture
def add(store):
    async def put(*item_ids: str, ingredients: tuple[str, ...] = ()) -> dict[str, list[str]]:
        return await shopping.async_add_things(store, list(item_ids), list(ingredients), Context())

    return put


@pytest.fixture
def heard(hass: HomeAssistant, groceries):
    """The list changed, and Home Assistant hears of it."""

    async def change(text: str | None = None, **values: Any) -> None:
        if text is not None:
            groceries.change(text, **values)
        groceries.async_write_ha_state()
        await hass.async_block_till_done()

    return change


def _entries(store) -> list[dict[str, Any]]:
    return list(store.data["list_entries"].values())


def _shown(store) -> list[dict[str, Any]]:
    return [{key: value for key, value in one.items() if key != "id" and value} for one in bought.for_panel(store.data)]


def _cellar(store) -> str:
    return bars.save_bar(store.data, {"name": "Cellar"}, None, None)["id"]


# --- Which entries are Swizzle's ------------------------------------------------------


async def test_an_entry_is_known_by_its_id_on_the_list(store, groceries, add) -> None:
    gin = _item(store, "london_dry_gin", label="Tanqueray", status="out")
    await add(gin, ingredients=("mint",))
    assert [(one["list"], one["uid"], one["text"], one["item_ids"], one["ingredient_id"]) for one in _entries(store)] == [
        (LIST, "0", "Tanqueray (London dry gin)", [gin], None),
        (LIST, "1", "Mint", [], "mint"),
    ]


async def test_what_somebody_typed_is_never_followed(store, groceries, add, heard) -> None:
    lime = _item(store, "lime", status="out")
    groceries.type("Limes")
    assert (await add(lime))["already"] == ["Limes"]
    await heard("Limes", status=TICKED)
    assert store.data["items"][lime]["status"] == "out" and _entries(store) == [] == _shown(store)


async def test_the_same_text_typed_beside_swizzles_entry_is_not_it(store, groceries, add, heard) -> None:
    lime = _item(store, "lime", status="out")
    await add(lime)
    groceries.type("Limes")
    groceries._attr_todo_items[1].status = TICKED
    await heard()
    assert store.data["items"][lime]["status"] == "out"


async def test_with_any_doubt_an_entry_is_not_followed(store, groceries, add) -> None:
    lime, mint = _item(store, "lime", status="out"), _item(store, "mint", status="out")
    groceries.numbered = False  # a list that gives no ids
    assert (await add(lime))["added"] == ["Limes"]
    assert _entries(store) == []
    groceries.numbered = True
    create = groceries.async_create_todo_item

    async def together(item: TodoItem) -> None:
        groceries.type(item.summary)  # somebody typed it at the same moment
        await create(item)

    groceries.async_create_todo_item = together
    assert (await add(mint))["added"] == ["Mint"]
    assert _entries(store) == []


async def test_one_added_only_by_its_text_is_not_followed(store, groceries) -> None:
    """The function as it was, for who calls it without saying what a text is for."""
    await shopping.async_add(store, ["Limes"], Context())
    assert groceries.texts == ["Limes"] and _entries(store) == []


# --- One item, by itself ----------------------------------------------------------------


@pytest.mark.parametrize(
    "more",
    [
        {},
        {"size_ml": 700, "remaining_ml": 300, "label": "Tanqueray", "opened_on": "2026-01-01", "best_before": "2026-06-01"},
        {"spares": 2, "not_first": True},
        {"count": 6, "bought_on": "2026-05-01"},
    ],
)
@pytest.mark.parametrize("status", ["out", "low"])
async def test_it_comes_back_just_as_with_the_panels_button(hass, hass_ws_client, store, groceries, add, heard, more, status) -> None:
    """The same thing twice, at two bars: one is ticked off on the list, the other bought in the panel."""
    ids = [_item(store, "london_dry_gin", **more), _item(store, "london_dry_gin", **more)]
    store.data["items"][ids[1]]["bar_id"] = _cellar(store)
    client = await hass_ws_client(hass)
    for one in ids:
        await _send(client, "item/status", item_id=one, status=status)
    was = dict(store.data["items"][ids[0]])
    text = (await add(ids[0]))["added"][0]
    await heard(text, status=TICKED)
    await _send(client, "item/bought", item_id=ids[1])
    there, button = ({key: store.data["items"][one][key] for key in bought.STOCK} for one in ids)
    assert {**there, "amount_at": None} == {**button, "amount_at": None}
    assert there["spares"] - was["spares"] == (1 if status == "low" and more.get("remaining_ml") else 0)
    assert there["remaining_ml"] == (700 if status == "out" and more.get("remaining_ml") else was["remaining_ml"])
    assert there["status"] == "have" and (there["bought_on"] == dt_util.now().date().isoformat()) is (status == "out")
    assert _shown(store) == [{"item_id": ids[0]}]

    entry = _entries(store)[0]["id"]
    assert await _send(client, "shopping/undo", entry_id=entry) is None
    assert {key: store.data["items"][ids[0]][key] for key in bought.STOCK} == {key: was[key] for key in bought.STOCK}
    assert _shown(store) == []
    # The entry is still ticked off on the list, which is no news.
    await heard()
    assert store.data["items"][ids[0]]["status"] == status
    assert await _send(client, "shopping/undo", entry_id=entry) == "bought_changed"


async def test_a_tick_and_a_new_entry_at_once(hass, store, groceries, add, heard) -> None:
    """As many are waiting as before, so the state of the list says nothing."""
    lime = _item(store, "lime", status="out")
    await add(lime)
    before = hass.states.get(LIST).state
    groceries.type("Milk")
    await heard("Limes", status=TICKED)
    assert hass.states.get(LIST).state == before
    assert store.data["items"][lime]["status"] == "have"


async def test_nothing_happens_when_somebody_was_first(store, groceries, add, heard) -> None:
    lime = _item(store, "lime", status="out")
    await add(lime)
    bars.set_status(store.data, lime, "have", dt_util.now().date() - timedelta(days=1))
    was = dict(store.data["items"][lime])
    await heard("Limes", status=TICKED)
    assert store.data["items"][lime] == was and _shown(store) == []


async def test_the_day_is_the_lists_when_it_says_so(store) -> None:
    now = datetime.fromisoformat(f"{DAY}T12:00:00+00:00")
    assert bought._day("2026-06-12T18:00:00+00:00", now).isoformat() == "2026-06-12"
    for no_use in (None, "", "yesterday", "2027-01-01T00:00:00+00:00"):
        assert bought._day(no_use, now).isoformat() == DAY


async def test_one_that_waits_is_for_whatever_else_says_the_same(store, groceries, add, heard) -> None:
    here = _item(store, "lime", status="out")
    await add(here)
    there = _item(store, "lime", status="out", bar_id=_cellar(store))
    assert (await add(there))["already"] == ["Limes"]
    await heard("Limes", status=TICKED)
    assert _shown(store) == [{"which": [here, there]}]


async def test_an_item_that_is_moved_into_another_is_that_one(store, groceries, add, heard) -> None:
    cellar = _cellar(store)
    here, there = _item(store, "lime", status="out"), _item(store, "lime", status="out", bar_id=cellar)
    await add(here)
    assert bars.move_item(store.data, here, cellar, None, None)["id"] == there
    store.async_changed()
    await heard("Limes", status=TICKED)
    assert store.data["items"][there]["status"] == "have"


# --- What never counts ------------------------------------------------------------------


@pytest.mark.parametrize(
    "change",
    [
        lambda todo: todo.remove("Limes"),
        lambda todo: todo.change("Limes", summary="Lemons"),
        lambda todo: todo.change("Limes", summary="Lemons", status=TICKED),
    ],
    ids=["deleted", "renamed", "renamed and ticked off"],
)
async def test_an_entry_that_is_deleted_or_renamed(store, groceries, add, heard, change) -> None:
    lime = _item(store, "lime", status="out")
    await add(lime)
    change(groceries)
    await heard()
    assert store.data["items"][lime]["status"] == "out" and _entries(store) == []
    # Not when it says the same again, either.
    groceries.change("Lemons", summary="Limes", status=TICKED)
    await heard()
    assert store.data["items"][lime]["status"] == "out"


async def test_a_list_that_was_replaced_in_settings(hass, hass_ws_client, store, groceries, add, heard) -> None:
    lime = _item(store, "lime", status="out")
    await add(lime)
    client = await hass_ws_client(hass)
    await _send(client, "settings/save", shopping_list="todo.other")
    await heard("Limes", status=TICKED)
    assert _entries(store) == []
    await _send(client, "settings/save", shopping_list=LIST)
    await heard()
    assert store.data["items"][lime]["status"] == "out"


@pytest.mark.parametrize("state", ["unavailable", "unknown"])
async def test_a_list_that_doesnt_answer(hass, store, groceries, add, heard, state) -> None:
    lime = _item(store, "lime", status="out")
    await add(lime)
    items, groceries._attr_todo_items = groceries._attr_todo_items, []
    hass.states.async_set(LIST, state)
    await hass.async_block_till_done()
    assert store.data["items"][lime]["status"] == "out" and len(_entries(store)) == 1
    hass.states.async_remove(LIST)
    await hass.async_block_till_done()
    assert len(_entries(store)) == 1
    # It is back, and was ticked off meanwhile.
    groceries._attr_todo_items = items
    await heard("Limes", status=TICKED)
    assert store.data["items"][lime]["status"] == "have"


async def test_a_list_that_goes_silent_while_it_is_read(hass, store, groceries, add, monkeypatch) -> None:
    lime = _item(store, "lime", status="out")
    await add(lime)

    async def read(*_: Any) -> list[Any]:
        hass.states.async_set(LIST, "unavailable")
        return []

    monkeypatch.setattr(bought, "async_read", read)
    groceries.change("Limes", status=TICKED)
    groceries.async_write_ha_state()
    await hass.async_block_till_done()
    assert store.data["items"][lime]["status"] == "out" and len(_entries(store)) == 1


# --- While Home Assistant was off ---------------------------------------------------------


@pytest.mark.parametrize("list_first", [True, False])
async def test_ticked_while_home_assistant_was_off(hass, loaded_entry, store, groceries, add, list_first) -> None:
    lime, mint = _item(store, "lime", status="out"), _item(store, "mint", status="out")
    await add(lime, mint)
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    hass.states.async_remove(LIST)
    groceries.change("Limes", status=TICKED)
    groceries.remove("Mint")
    if list_first:
        groceries.async_write_ha_state()
    assert await hass.config_entries.async_setup(loaded_entry.entry_id)
    await hass.async_block_till_done()
    new = loaded_entry.runtime_data.store
    assert new is not store
    if not list_first:
        assert new.data["items"][lime]["status"] == "out"
        groceries.async_write_ha_state()
        await hass.async_block_till_done()
    assert [new.data["items"][one]["status"] for one in (lime, mint)] == ["have", "out"]
    assert len(new.data["list_entries"]) == 1


async def test_nothing_is_followed_once_swizzle_is_unloaded(hass, loaded_entry, store, groceries, add, heard) -> None:
    lime = _item(store, "lime", status="out")
    await add(lime)
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    await heard("Limes", status=TICKED)
    assert store.data["items"][lime]["status"] == "out"


# --- Unticked -----------------------------------------------------------------------------


async def test_unticked_soon_it_was_a_slip(store, groceries, add, heard, freezer) -> None:
    gin = _item(store, "london_dry_gin", size_ml=700, remaining_ml=20, status="low", opened_on="2026-01-01")
    was = dict(store.data["items"][gin])
    await add(gin)
    await heard("London dry gin", status=TICKED)
    assert store.data["items"][gin]["status"] == "have"
    freezer.tick(timedelta(minutes=59))
    await heard("London dry gin", status=WAITS)
    assert {key: store.data["items"][gin][key] for key in bought.STOCK} == {key: was[key] for key in bought.STOCK}
    assert _shown(store) == []
    # And it is followed as before.
    await heard("London dry gin", status=TICKED)
    assert store.data["items"][gin]["status"] == "have"


async def test_unticked_later_it_is_to_buy_again(store, groceries, add, heard, freezer) -> None:
    lime = _item(store, "lime", status="out")
    await add(lime)
    await heard("Limes", status=TICKED)
    freezer.tick(timedelta(hours=2))
    await heard("Limes", status=WAITS)
    assert store.data["items"][lime]["status"] == "have" and _shown(store) == []
    bars.set_status(store.data, lime, "out", dt_util.now().date())
    await heard("Limes", status=TICKED)
    assert store.data["items"][lime]["status"] == "have"


async def test_unticked_after_something_else_happened(store, groceries, add, heard) -> None:
    """Going back would undo that too."""
    gin = _item(store, "london_dry_gin", size_ml=700, remaining_ml=0, status="out")
    await add(gin)
    await heard("London dry gin", status=TICKED)
    bars.save_item(store.data, {"remaining_ml": 640}, gin, None)
    assert _shown(store) == []
    await heard("London dry gin", status=WAITS)
    assert store.data["items"][gin]["remaining_ml"] == 640


# --- What is asked --------------------------------------------------------------------------


async def test_at_two_bars_the_panel_asks_which(hass, hass_ws_client, store, groceries, add, heard) -> None:
    here, there = _item(store, "lime", status="out"), _item(store, "lime", status="out", bar_id=_cellar(store))
    assert (await add(here, there))["added"] == ["Limes"]
    await heard("Limes", status=TICKED)
    assert [store.data["items"][one]["status"] for one in (here, there)] == ["out", "out"]
    assert _shown(store) == [{"which": [here, there]}]
    client = await hass_ws_client(hass)
    await _send(client, "item/status", item_id=there, status="have")
    (one,) = (await _send(client, "data"))["bought"]
    assert (one["which"], one["item_id"], one["ingredient_id"]) == ([here], None, None)
    assert await _send(client, "shopping/dismiss", entry_id=one["id"]) is None
    assert (await _send(client, "data"))["bought"] == []
    assert await _send(client, "shopping/dismiss", entry_id="nope") == "not_found"


async def test_an_ingredient_without_an_item_is_offered(store, groceries, add, heard) -> None:
    await add(ingredients=("gin",))
    items = dict(store.data["items"])
    await heard("Gin", status=TICKED)
    assert store.data["items"] == items, "nothing was made up"
    assert _shown(store) == [{"ingredient_id": "gin"}]
    # Added as what it turned out to be, the question is answered.
    gin = _item(store, "london_dry_gin", label="Tanqueray")
    assert _shown(store) == []
    bars.delete_item(store.data, gin)
    assert _shown(store) == [{"ingredient_id": "gin"}]
    await heard("Gin", status=WAITS)
    assert _shown(store) == []


async def test_more_of_what_is_there_is_offered_too(store, groceries, add, heard) -> None:
    """A menu can need more than there is. Without a measured bottle nothing says what the new one stands beside."""
    _item(store, "london_dry_gin")
    await add(ingredients=("london_dry_gin",))
    await heard("London dry gin", status=TICKED)
    assert _shown(store) == [{"ingredient_id": "london_dry_gin"}]


async def test_an_ingredient_that_an_item_stands_for_is_that_item(store, groceries, add, heard) -> None:
    lime = _item(store, "lime", status="out")
    await add(ingredients=("lime",))
    await heard("Limes", status=TICKED)
    assert store.data["items"][lime]["status"] == "have"


async def test_another_bottle_of_it_is_not_taken_for_it(store, groceries, add, heard) -> None:
    gin = _item(store, "london_dry_gin", label="Tanqueray", status="out")
    await add(ingredients=("london_dry_gin",))
    await heard("London dry gin", status=TICKED)
    assert store.data["items"][gin]["status"] == "out"
    assert _shown(store) == [{"ingredient_id": "london_dry_gin"}]


# --- Forgetting -------------------------------------------------------------------------------


async def test_it_is_shown_for_a_week_also_when_cleared_from_the_list(hass, store, groceries, add, heard, freezer) -> None:
    lime = _item(store, "lime", status="out")
    await add(lime, ingredients=("mint",))
    await heard("Limes", status=TICKED)
    await heard("Mint", status=TICKED)
    groceries.remove("Limes")
    groceries.remove("Mint")
    await heard()
    assert _shown(store) == [{"item_id": lime}, {"ingredient_id": "mint"}] or _shown(store) == [{"ingredient_id": "mint"}, {"item_id": lime}]
    freezer.tick(timedelta(days=8))
    async_fire_time_changed(hass)
    store.async_new_day()
    await hass.async_block_till_done()
    assert _entries(store) == [] and store.data["items"][lime]["status"] == "have"


async def test_what_is_deleted_in_swizzle_is_forgotten(store, groceries, add, heard) -> None:
    lime = _item(store, "lime", status="out")
    own = bars.save_ingredient(store.data, {"name": "Shrub", "kind": "syrup"}, None, None)["id"]
    await add(lime, ingredients=(own,))
    assert len(_entries(store)) == 2
    bars.delete_item(store.data, lime)
    bars.delete_ingredient(store.data, own)
    store.async_changed()
    assert _entries(store) == []
    await heard("Limes", status=TICKED)
    assert store.data["items"] == {}


# --- Who, and from where else -------------------------------------------------------------------


async def test_a_read_only_user_undoes_and_dismisses_nothing(hass, hass_ws_client, store, groceries, add, heard) -> None:
    user = await hass.auth.async_create_user("Guest")
    store.data["settings"]["read_only_users"] = [user.id]
    lime = _item(store, "lime", status="out")
    await add(lime)
    await heard("Limes", status=TICKED)
    refresh = await hass.auth.async_create_refresh_token(user, "https://example.com/app")
    client = await hass_ws_client(hass, hass.auth.async_create_access_token(refresh))
    (one,) = (await _send(client, "data"))["bought"]
    for command in ("undo", "dismiss"):
        assert await _send(client, f"shopping/{command}", entry_id=one["id"]) == "read_only"
    # A tick is nobody's, and counts all the same.
    assert store.data["items"][lime]["status"] == "have"


async def test_what_an_action_added_is_followed(hass, store, groceries, heard) -> None:
    lime = _item(store, "lime", status="out")
    gin = _item(store, "london_dry_gin", label="Tanqueray", status="low")
    await hass.services.async_call(
        DOMAIN, "add_to_shopping_list", {"items": ["limes", "Tanqueray", "mint"]}, blocking=True, return_response=True
    )
    assert [(one["item_ids"], one["ingredient_id"]) for one in _entries(store)] == [([lime], None), ([gin], None), ([], "mint")]
    await heard("Limes", status=TICKED)
    assert store.data["items"][lime]["status"] == "have"


# --- With how much, from an evening's list (SPEC §7e) -------------------------------------


@pytest.mark.parametrize("describes", [False, True])
async def test_with_an_amount_it_is_followed_too(hass, store, describes, heard, groceries) -> None:
    if describes:
        groceries._attr_supported_features |= TodoListEntityFeature.SET_DESCRIPTION_ON_ITEM
        await heard()
    lime = _item(store, "lime", status="out")
    done = await shopping.async_add_things(store, [], ["lime"], Context(), amounts={"lime": "8"})
    text = "Limes" if describes else "Limes (8)"
    assert done["added"] == ["Limes"] and groceries.texts == [text] == [one["text"] for one in _entries(store)]
    # Asked for again without an amount, it is the same entry.
    assert (await shopping.async_add_things(store, [lime], [], Context()))["already"] == ["Limes"]
    await heard(text, status=TICKED)
    assert store.data["items"][lime]["status"] == "have" and _shown(store) == [{"item_id": lime}]


async def test_more_of_a_bottle_there_is_some_of_is_a_spare(store, groceries, add, heard) -> None:
    gin = _item(store, "london_dry_gin", size_ml=700, remaining_ml=100)
    lime = _item(store, "lime", count=2)
    was = dict(store.data["items"][gin])
    await add(gin, lime)
    await heard("London dry gin", status=TICKED)
    item = store.data["items"][gin]
    assert (item["status"], item["remaining_ml"], item["spares"]) == ("have", 100, 1)
    assert _shown(store) == [{"item_id": gin}]
    await heard("London dry gin", status=WAITS)  # a slip
    assert {key: item[key] for key in bought.STOCK} == {key: was[key] for key in bought.STOCK}
    # How many limes came home isn't known.
    await heard("Limes", status=TICKED)
    assert store.data["items"][lime]["count"] == 2 and _shown(store) == []


async def test_an_ingredient_asked_for_beside_its_one_open_bottle(store, groceries, heard) -> None:
    """As the list for an evening asks for it: by what it is, not by which bottle."""
    gin = _item(store, "gin", size_ml=700, remaining_ml=100)
    await shopping.async_add_things(store, [], ["gin"], Context(), amounts={"gin": "1 × 700 ml"})
    await heard("Gin (1 × 700 ml)", status=TICKED)
    assert (store.data["items"][gin]["remaining_ml"], store.data["items"][gin]["spares"]) == (100, 1)
    assert _shown(store) == [{"item_id": gin}]


async def test_with_two_open_bottles_or_a_brand_it_is_offered(store, groceries, add, heard) -> None:
    for _ in range(2):
        _item(store, "gin", size_ml=700, remaining_ml=100)
    _item(store, "campari", label="Campari", size_ml=700, remaining_ml=100)
    await add(ingredients=("gin", "campari"))
    await heard("Gin", status=TICKED)
    await heard("Campari", status=TICKED)
    assert sorted(one["ingredient_id"] for one in _shown(store)) == ["campari", "gin"]
    assert not any(one["spares"] for one in store.data["items"].values())
