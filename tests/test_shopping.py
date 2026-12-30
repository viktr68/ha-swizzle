"""The shopping list: a to-do list in Home Assistant, which Swizzle only adds to (SPEC §8a)."""

from __future__ import annotations

from typing import Any

import pytest

from homeassistant.components.todo import DOMAIN as TODO, TodoItem, TodoItemStatus, TodoListEntity, TodoListEntityFeature
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_component import DATA_INSTANCES
from homeassistant.setup import async_setup_component

from custom_components.swizzle import bars, shopping
from custom_components.swizzle.messages import SwizzleError

LIST = "todo.groceries"


class Groceries(TodoListEntity):
    """A to-do list as an integration of the household's would have it."""

    _attr_name = "Groceries"
    _attr_should_poll = False
    entity_id = LIST

    def __init__(self, features: int = TodoListEntityFeature.CREATE_TODO_ITEM) -> None:
        self._attr_supported_features = TodoListEntityFeature(features)
        self._attr_todo_items = []
        self.fails = False

    async def async_create_todo_item(self, item: TodoItem) -> None:
        if self.fails:
            raise HomeAssistantError("the service is down")
        self._attr_todo_items = [*self._attr_todo_items, TodoItem(item.summary, str(len(self._attr_todo_items)), TodoItemStatus.NEEDS_ACTION)]
        self.async_write_ha_state()

    @property
    def texts(self) -> list[str]:
        return [one.summary for one in self._attr_todo_items]


async def with_list(hass: HomeAssistant, entity: Groceries) -> Groceries:
    assert await async_setup_component(hass, TODO, {})
    await hass.data[DATA_INSTANCES][TODO].async_add_entities([entity])
    await hass.async_block_till_done()
    return entity


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


@pytest.fixture
async def groceries(hass: HomeAssistant, store) -> Groceries:
    entity = await with_list(hass, Groceries())
    store.data["settings"]["shopping_list"] = LIST
    return entity


def _item(store, ingredient_id: str, **more: Any) -> str:
    bar = next(iter(store.data["bars"]))
    return bars.add_item(store.data, {"ingredient_id": ingredient_id, "bar_id": bar, **more}, None)["id"]


async def _why(store) -> str:
    with pytest.raises(SwizzleError) as err:
        await shopping.async_add(store, ["Limes"], Context())
    return err.value.key


async def test_what_is_written_on_it(store, groceries) -> None:
    ids = [_item(store, "london_dry_gin", label="Tanqueray"), _item(store, "campari", label="Campari"), _item(store, "lime")]
    done = await shopping.async_add_things(store, ids, ["orange"], Context())
    assert groceries.texts == ["Tanqueray (London dry gin)", "Campari", "Limes", "Oranges"]
    assert done == {"added": groceries.texts, "already": []}


async def test_it_is_written_in_home_assistants_language(hass, store, groceries) -> None:
    hass.config.language = "sv"
    await shopping.async_add_things(store, [], ["lime"], Context())
    assert groceries.texts == ["Limefrukter"]


async def test_what_is_waiting_there_isnt_added_again(store, groceries) -> None:
    await shopping.async_add(store, ["Limes", "Limes"], Context())
    assert await shopping.async_add(store, ["limes", "Mint"], Context()) == {"added": ["Mint"], "already": ["limes"]}
    # Ticked off in the shop, and out again later: then it is something to buy again.
    groceries._attr_todo_items[0].status = TodoItemStatus.COMPLETED
    assert await shopping.async_add(store, ["Limes"], Context()) == {"added": ["Limes"], "already": []}


async def test_it_is_off_until_a_list_is_picked(store) -> None:
    assert await _why(store) == "no_list"


async def test_a_list_that_was_removed(store) -> None:
    store.data["settings"]["shopping_list"] = "todo.gone"
    assert await _why(store) == "list_gone"


async def test_a_list_that_doesnt_answer(hass, store, groceries) -> None:
    hass.states.async_set(LIST, "unavailable")
    assert await _why(store) == "list_silent"
    assert groceries.texts == []


async def test_a_list_nothing_can_be_added_to(hass, store) -> None:
    await with_list(hass, Groceries(0))
    store.data["settings"]["shopping_list"] = LIST
    assert await _why(store) == "list_locked"


async def test_a_list_that_fails(store, groceries) -> None:
    groceries.fails = True
    assert await _why(store) == "list_failed"


# --- From the panel ---------------------------------------------------------------


async def _send(client, command: str, **values: Any) -> Any:
    await client.send_json_auto_id({"type": f"swizzle/{command}", **values})
    reply = await client.receive_json()
    return reply["result"] if reply["success"] else reply["error"]["translation_key"]


async def test_the_panel_picks_a_list_and_adds_to_it(hass, hass_ws_client, store) -> None:
    entity = await with_list(hass, Groceries())
    client = await hass_ws_client(hass)
    lime = _item(store, "lime")
    assert await _send(client, "shopping/add", item_ids=[lime]) == "no_list"
    await _send(client, "settings/save", shopping_list=LIST, shopping_low=True)
    assert (await _send(client, "data"))["settings"]["shopping_low"] is True
    assert (await _send(client, "shopping/add", item_ids=[lime], ingredient_ids=["mint"]))["added"] == ["Limes", "Mint"]
    assert entity.texts == ["Limes", "Mint"]
    assert await _send(client, "shopping/add", item_ids=["nope"]) == "not_found"
    await _send(client, "settings/save", shopping_list=None)
    assert await _send(client, "shopping/add", item_ids=[lime]) == "no_list"


async def test_only_a_to_do_list_can_be_picked(hass, hass_ws_client, store) -> None:
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "swizzle/settings/save", "shopping_list": "light.kitchen"})
    assert (await client.receive_json())["error"]["code"] == "invalid_format"


async def test_a_read_only_user_adds_nothing(hass, hass_ws_client, hass_admin_user, store, groceries) -> None:
    user = await hass.auth.async_create_user("Guest")
    store.data["settings"]["read_only_users"] = [user.id]
    refresh = await hass.auth.async_create_refresh_token(user, "https://example.com/app")
    client = await hass_ws_client(hass, hass.auth.async_create_access_token(refresh))
    assert await _send(client, "shopping/add", ingredient_ids=["lime"]) == "read_only"
    assert groceries.texts == []
