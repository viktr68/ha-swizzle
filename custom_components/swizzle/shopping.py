"""The shopping list (SPEC §8a): a to-do list in Home Assistant that the household already uses.

Swizzle keeps no list of its own and ticks nothing off there. It only adds, with `todo.add_item`, and
remembers which entries are its own, so that it learns when they are ticked off (bought.py).
"""

from __future__ import annotations

import logging

from homeassistant.const import ATTR_ENTITY_ID, ATTR_SUPPORTED_FEATURES, STATE_UNAVAILABLE
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import HomeAssistantError

from . import bars, bought
from .messages import SwizzleError
from .naming import Names
from .records import Record
from .storage import SwizzleData

_LOGGER = logging.getLogger(__name__)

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


def _same(text: str) -> str:
    return text.strip().casefold()


def _says(text: str, summary: str) -> bool:
    """Whether an entry says this, with an amount after it or without."""
    return _same(summary) == _same(text) or _same(summary).startswith(f"{_same(text)} (")


async def _waiting(hass: HomeAssistant, entity_id: str, context: Context) -> list[Record]:
    """What is on the list and not ticked off, and says something."""
    found = await bought.async_read(hass, entity_id, context)
    return [one for one in found if one.get("status") == bought.WAITING and one.get("summary")]


async def _follow(store: SwizzleData, entity_id: str, before: list[Record], written: str, what: Record, context: Context) -> None:
    """Remember the entry that was just added, when there is no doubt which one that is. `written` is what it
    says on the list, with the amount when that is in it."""
    try:
        now = await _waiting(store.hass, entity_id, context)
    except HomeAssistantError:
        return  # it is on the list all the same
    known = {one.get("uid") for one in before}
    new = [one for one in now if one.get("uid") not in known and _same(one["summary"]) == _same(written)]
    if len(new) == 1 and new[0].get("uid"):
        bought.remember(store.data, entity_id, new[0]["uid"], new[0]["summary"].strip(), what)
        store.async_changed(bar=False)


async def async_add(
    store: SwizzleData,
    texts: list[str],
    context: Context,
    wanted: dict[str, Record] | None = None,
    *,
    amounts: dict[str, str] | None = None,
) -> dict[str, list[str]]:
    """Put these on the list, each once: what is waiting there already stays as it is. `wanted` says what a
    text is for (`bought.what_for`); without that, nothing is learnt when it is ticked off. `amounts` is how much
    of it to buy: it goes in the description, or after the text on a list that has none. Both are by text."""
    entity_id, hass = list_of(store), store.hass
    describes = hass.states.get(entity_id).attributes[ATTR_SUPPORTED_FEATURES] & CAN_DESCRIBE
    done: dict[str, list[str]] = {"added": [], "already": []}
    try:
        for text in dict.fromkeys(texts):
            what = (wanted or {}).get(text)
            waiting = await _waiting(hass, entity_id, context)
            if there := [one for one in waiting if _says(text, one["summary"])]:
                done["already"].append(text)
                # Only an entry of Swizzle's own is for something.
                own = [ours for one in there if (ours := bought.waiting_entry(store.data, entity_id, one.get("uid")))]
                if what and own and bought.also_for(own[0], what):
                    store.async_changed(bar=False)
                continue
            entry = {"item": text}
            if amount := (amounts or {}).get(text):
                entry = {"item": text, "description": amount} if describes else {"item": f"{text} ({amount})"}
            await hass.services.async_call(
                bought.TODO, "add_item", {ATTR_ENTITY_ID: entity_id, **entry}, blocking=True, context=context
            )
            done["added"].append(text)
            if what:
                await _follow(store, entity_id, waiting, entry["item"], what, context)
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
    items: dict[str, list[str]] = {}
    for one in item_ids:
        items.setdefault(text_for(names, item_id=one), []).append(one)
    ingredients = {text_for(names, ingredient_id=one): one for one in ingredient_ids}
    texts = [*items, *ingredients]
    wanted = {text: bought.what_for(store.data, items.get(text, []), ingredients.get(text)) for text in texts}
    much = amounts or {}
    ids = [(text, one) for text, some in items.items() for one in some] + list(ingredients.items())
    return await async_add(store, texts, context, wanted, amounts={text: much[one] for text, one in ids if much.get(one)})
