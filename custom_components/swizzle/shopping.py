"""The shopping list (SPEC §8a): a to-do list in Home Assistant that the household already uses.

Swizzle keeps no list of its own and ticks nothing off there. It only adds, with `todo.add_item`.
"""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.const import ATTR_ENTITY_ID, ATTR_SUPPORTED_FEATURES, STATE_UNAVAILABLE
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import HomeAssistantError

from . import bars
from .messages import SwizzleError
from .naming import Names
from .storage import SwizzleData

_LOGGER = logging.getLogger(__name__)

TODO = "todo"
CAN_ADD = 1  # TodoListEntityFeature.CREATE_TODO_ITEM; `todo` isn't imported, since it may not be set up
CAN_DESCRIBE = 64  # SET_DESCRIPTION_ON_ITEM


def list_of(store: SwizzleData) -> str:
    """The list picked in Settings, when something can be added to it now; else why not.

    Home Assistant itself says nothing when an action is aimed at a list that is gone or doesn't
    answer: it just isn't done. So it is looked up first.
    """
    if (entity_id := store.settings["shopping_list"]) is None:
        raise SwizzleError("no_list")
    if (state := store.hass.states.get(entity_id)) is None:
        raise SwizzleError("list_gone")
    if state.state == STATE_UNAVAILABLE:
        raise SwizzleError("list_silent")
    if not state.attributes.get(ATTR_SUPPORTED_FEATURES, 0) & CAN_ADD:
        raise SwizzleError("list_locked")
    return entity_id


def text_for(names: Names, *, item_id: str | None = None, ingredient_id: str | None = None) -> str:
    """What is written on the list: "Limes", or "Tanqueray (London dry gin)" for a bottle with a label."""
    if item_id is None:
        return names.ingredient(ingredient_id)
    item = names.data["items"][item_id]
    style = names.ingredient(item["ingredient_id"])
    if not item["label"]:
        return style
    return item["label"] if style.casefold() in item["label"].casefold() else f"{item['label']} ({style})"


def _is_waiting(text: str, waiting: set[str]) -> bool:
    """Whether it is there already, with an amount after it or without."""
    text = text.casefold()
    return any(one == text or one.startswith(f"{text} (") for one in waiting)


async def _waiting(hass: HomeAssistant, entity_id: str, context: Context) -> set[str]:
    """What is on the list and not ticked off, to compare."""
    found: Any = await hass.services.async_call(
        TODO,
        "get_items",
        {ATTR_ENTITY_ID: entity_id, "status": ["needs_action"]},
        blocking=True,
        context=context,
        return_response=True,
    )
    return {one["summary"].strip().casefold() for one in found.get(entity_id, {}).get("items", []) if one.get("summary")}


async def async_add(
    store: SwizzleData, texts: list[str], context: Context, *, amounts: dict[str, str] | None = None
) -> dict[str, list[str]]:
    """Put these on the list, each once: what is waiting there already stays as it is. `amounts`, by text, is how
    much to buy: it goes in the description, or after the text on a list that has none."""
    entity_id, hass = list_of(store), store.hass
    describes = hass.states.get(entity_id).attributes[ATTR_SUPPORTED_FEATURES] & CAN_DESCRIBE
    done: dict[str, list[str]] = {"added": [], "already": []}
    try:
        waiting = await _waiting(hass, entity_id, context)
        for text in dict.fromkeys(texts):
            if _is_waiting(text, waiting):
                done["already"].append(text)
                continue
            what = {"item": text}
            if amount := (amounts or {}).get(text):
                what = {"item": text, "description": amount} if describes else {"item": f"{text} ({amount})"}
            await hass.services.async_call(TODO, "add_item", {ATTR_ENTITY_ID: entity_id, **what}, blocking=True, context=context)
            done["added"].append(text)
    except HomeAssistantError as err:
        _LOGGER.warning("Couldn't add to %s: %s", entity_id, err)
        raise SwizzleError("list_failed") from err
    return done


async def async_add_things(
    store: SwizzleData, item_ids: list[str], ingredient_ids: list[str], context: Context, *, amounts: dict[str, str] | None = None
) -> dict[str, list[str]]:
    """The same for items at a bar, and for ingredients that no bar has. `amounts` is by id."""
    names = Names(store.data, store.hass.config.language)
    for item_id in item_ids:
        if item_id not in store.data["items"]:
            raise SwizzleError("not_found")
    for ingredient_id in ingredient_ids:
        bars.ingredient(store.data, ingredient_id)
    texts = {one: text_for(names, item_id=one) for one in item_ids}
    texts |= {one: text_for(names, ingredient_id=one) for one in ingredient_ids}
    how_much = {text: amounts[one] for one, text in texts.items() if amounts and amounts.get(one)}
    return await async_add(store, list(texts.values()), context, amounts=how_much)
