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


async def async_add(store: SwizzleData, texts: list[str], context: Context) -> dict[str, list[str]]:
    """Put these on the list, each once: what is waiting there already stays as it is."""
    entity_id, hass = list_of(store), store.hass
    done: dict[str, list[str]] = {"added": [], "already": []}
    try:
        waiting = await _waiting(hass, entity_id, context)
        for text in dict.fromkeys(texts):
            if text.casefold() in waiting:
                done["already"].append(text)
                continue
            await hass.services.async_call(
                TODO, "add_item", {ATTR_ENTITY_ID: entity_id, "item": text}, blocking=True, context=context
            )
            done["added"].append(text)
    except HomeAssistantError as err:
        _LOGGER.warning("Couldn't add to %s: %s", entity_id, err)
        raise SwizzleError("list_failed") from err
    return done


async def async_add_things(
    store: SwizzleData, item_ids: list[str], ingredient_ids: list[str], context: Context
) -> dict[str, list[str]]:
    """The same for items at a bar, and for ingredients that no bar has."""
    names = Names(store.data, store.hass.config.language)
    for item_id in item_ids:
        if item_id not in store.data["items"]:
            raise SwizzleError("not_found")
    for ingredient_id in ingredient_ids:
        bars.ingredient(store.data, ingredient_id)
    texts = [text_for(names, item_id=one) for one in item_ids]
    texts += [text_for(names, ingredient_id=one) for one in ingredient_ids]
    return await async_add(store, texts, context)
