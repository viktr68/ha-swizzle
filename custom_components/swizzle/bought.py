"""Ticked off means bought (SPEC §8a): the entries Swizzle put on the household's to-do list, and what
becomes of them there.

An entry is known by the id the list gave it, never by its text. The first part is plain functions on the
store's data, as in bars.py; `Follower` reads the list for them.
"""

from __future__ import annotations

from collections.abc import Collection
from datetime import date, datetime, timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.const import ATTR_ENTITY_ID, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import CALLBACK_TYPE, Context, Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.event import async_track_state_change_event, async_track_state_report_event
from homeassistant.util import dt as dt_util

from . import bars, records
from .const import SIGNAL_CHANGED
from .messages import SwizzleError
from .records import Data, Record

if TYPE_CHECKING:
    from .storage import SwizzleData

TODO = "todo"
WAITING, TICKED = "needs_action", "completed"  # TodoItemStatus; `todo` isn't imported, since it may not be set up

SLIP = timedelta(hours=1)  # unticked within this, it was a mistake
SHOWN = timedelta(days=7)  # how long Shopping shows what came of a tick

# What buying something changes, to put it back: `stock` in frontend/src/model.ts.
STOCK = (
    *("status", "count", "spares", "size_ml", "remaining_ml", "amount_at"),
    *("bought_on", "opened_on", "best_before", "not_first", "homemade"),
)


# --- What was put on the list ---------------------------------------------------------


def _on_hand(item: Record) -> bool:
    return item["status"] != "out" or item["spares"] > 0


def _counting_as(data: Data, ingredient_id: str) -> list[str]:
    """The items there is some of that count as an ingredient by the tree."""
    return [
        one["id"] for one in data["items"].values() if _on_hand(one) and ingredient_id in bars.line_up(data, one["ingredient_id"])
    ]


def what_for(data: Data, item_ids: Collection[str], ingredient_id: str | None) -> Record:
    """What an entry is for: some items, or an ingredient that none stands for."""
    items = [data["items"][one] for one in dict.fromkeys(item_ids)]
    if not items and ingredient_id is not None:
        # Without a label it is written on the list just as the ingredient is.
        same = [one for one in data["items"].values() if one["ingredient_id"] == ingredient_id and not one["label"] and not one["unmixed"]]
        items = [one for one in same if one["status"] != "have"]
        # More of the one bottle there is some of: the new one stands beside it.
        if not items and len(open_ones := [one for one in same if one["remaining_ml"]]) == 1:
            items = open_ones
    needed = [one for one in items if one["status"] != "have"] or items
    if needed:
        had = [one["id"] for one in needed if one["status"] == "have"]  # and more of it is wanted (SPEC §7e)
        return {"item_ids": [one["id"] for one in needed], "ingredient_id": None, "had": had}
    return {"item_ids": [], "ingredient_id": ingredient_id, "had": _counting_as(data, ingredient_id) if ingredient_id else []}


def waiting_entry(data: Data, entity_id: str, uid: str) -> Record | None:
    """Swizzle's own entry with this id, while it waits to be ticked off."""
    return next(
        (one for one in data["list_entries"].values() if (one["list"], one["uid"], one["ticked_at"]) == (entity_id, uid, None)),
        None,
    )


def remember(data: Data, entity_id: str, uid: str, text: str, what: Record) -> None:
    """Follow an entry that Swizzle just put there."""
    # A list can use an id again, for something that was ticked off before.
    for one in list(data["list_entries"].values()):
        if (one["list"], one["uid"]) == (entity_id, uid):
            _let_go(data, one)
    entry = records.new(
        {"list": entity_id, "uid": uid, "text": text, **what, "ticked_at": None, "asks": False, "done": None}, None
    )
    data["list_entries"][entry["id"]] = entry


def also_for(entry: Record, what: Record) -> bool:
    """What is wanted is waiting there already: the entry is for this too. True when that is news."""
    more = [one for one in what["item_ids"] if one not in entry["item_ids"]]
    if more:
        had = entry["had"] if entry["item_ids"] else []  # else they are about the ingredient
        had = [*had, *(one for one in what["had"] if one in more)]
        records.changed(entry, {"item_ids": [*entry["item_ids"], *more], "ingredient_id": None, "had": had})
    return bool(more)


def _let_go(data: Data, entry: Record) -> None:
    """Stop following an entry. What came of a tick is still shown."""
    if entry["ticked_at"] is None:
        del data["list_entries"][entry["id"]]
    else:
        entry["uid"] = None


def tidy(data: Data, now: datetime) -> bool:
    """Forget what is about something that is gone, on a list that isn't used any more, or long ago.
    True when there was any."""
    picked, forgot = data["settings"].get("shopping_list"), False
    for entry in list(data["list_entries"].values()):
        there = [one for one in entry["item_ids"] if one in data["items"]]
        gone = there != entry["item_ids"]
        entry["item_ids"] = there
        if entry["done"] and entry["done"]["item_id"] not in data["items"]:
            entry["done"], gone = None, True
        ingredient_id = entry["ingredient_id"]
        known = ingredient_id is not None and bars.is_ingredient(data, ingredient_id)
        over = entry["ticked_at"] is not None and now - datetime.fromisoformat(entry["ticked_at"]) >= SHOWN
        if over or not (there or known):
            del data["list_entries"][entry["id"]]
            gone = True
        elif entry["uid"] is not None and entry["list"] != picked:
            _let_go(data, entry)
            gone = True
        forgot = forgot or gone
    return forgot


# --- What became of it ----------------------------------------------------------------


def seen(data: Data, entry_ids: Collection[str], found: dict[str, Record], now: datetime) -> bool:
    """The list was read: `found` is what is on it, by id. `entry_ids`: those followed when it was asked
    for, since a later one can't be in it. True when something changed."""
    changed = False
    for entry in [data["list_entries"][one] for one in entry_ids if one in data["list_entries"]]:
        if entry["uid"] is None:
            continue
        on_list = found.get(entry["uid"])
        if on_list is None or (on_list.get("summary") or "").strip() != entry["text"]:
            _let_go(data, entry)
        elif on_list.get("status") == TICKED and entry["ticked_at"] is None:
            _tick(data, entry, on_list.get("completed"), now)
        elif on_list.get("status") == WAITING and entry["ticked_at"] is not None:
            _untick(data, entry, now)
        else:
            continue
        changed = True
    return changed


def _day(completed: str | None, now: datetime) -> date:
    """The day it was ticked off, where the home is, when the list says so and it can be right."""
    today = dt_util.as_local(now).date()
    when = dt_util.parse_datetime(completed) if completed else None
    return min(dt_util.as_local(when).date(), today) if when else today


def _tick(data: Data, entry: Record, completed: str | None, now: datetime) -> None:
    """It was bought. One item that ran out or runs low is back, as with one tap on Bought in the panel;
    what Swizzle can't know is asked there."""
    entry["ticked_at"] = now.isoformat()
    entry["asks"] = len(entry["item_ids"]) != 1
    if entry["asks"]:
        return
    item = data["items"][entry["item_ids"][0]]
    if item["status"] == "have" and (item["id"] not in entry["had"] or not item["remaining_ml"]):
        return  # somebody was first, or there is no telling how many more there are
    before = {key: item[key] for key in STOCK}
    bars.buy(data, item["id"], _day(completed, now))
    entry["done"] = {"item_id": item["id"], "before": before, "after": {key: item[key] for key in STOCK}}


def _can_undo(data: Data, entry: Record) -> bool:
    """Whether the item is still as the tick left it."""
    if (done := entry["done"]) is None:
        return False
    item = data["items"].get(done["item_id"])
    return item is not None and all(item[key] == value for key, value in done["after"].items())


def _put_back(data: Data, entry: Record) -> None:
    bars.save_item(data, dict(entry["done"]["before"]), entry["done"]["item_id"], None)
    entry["done"] = None


def _untick(data: Data, entry: Record, now: datetime) -> None:
    """A slip, or something to buy again. Either way it is followed as when it was new."""
    if now - datetime.fromisoformat(entry["ticked_at"]) <= SLIP and _can_undo(data, entry):
        _put_back(data, entry)
    entry.update({"ticked_at": None, "asks": False, "done": None})


def undo(data: Data, entry_id: str) -> None:
    """It wasn't bought after all. The entry stays ticked off on the list."""
    entry = records.get(data["list_entries"], entry_id)
    if not _can_undo(data, entry):
        raise SwizzleError("bought_changed")
    _put_back(data, entry)


def dismiss(data: Data, entry_id: str) -> None:
    """Don't ask about it any more."""
    records.get(data["list_entries"], entry_id)["asks"] = False


def for_panel(data: Data) -> list[Record]:
    """What Shopping shows, the latest first: what is back in the bar and can be undone (`item_id`), and
    what is asked: which of some items it was (`which`), or whether to add an ingredient."""
    shown = []
    for entry in sorted(data["list_entries"].values(), key=lambda one: one["ticked_at"] or "", reverse=True):
        one: Record = {"id": entry["id"], "item_id": None, "which": [], "ingredient_id": None}
        if _can_undo(data, entry):
            one["item_id"] = entry["done"]["item_id"]
        elif entry["asks"] and entry["item_ids"]:
            one["which"] = [item_id for item_id in entry["item_ids"] if data["items"][item_id]["status"] != "have"]
        elif entry["asks"] and set(_counting_as(data, entry["ingredient_id"])) <= set(entry["had"]):
            one["ingredient_id"] = entry["ingredient_id"]
        if one["item_id"] or one["which"] or one["ingredient_id"]:
            shown.append(one)
    return shown


# --- Reading the list -------------------------------------------------------------------


async def async_read(hass: HomeAssistant, entity_id: str, context: Context | None = None) -> list[Record]:
    """Everything on a list, ticked off or not."""
    found: Any = await hass.services.async_call(
        TODO,
        "get_items",
        {ATTR_ENTITY_ID: entity_id, "status": [WAITING, TICKED]},
        blocking=True,
        context=context,
        return_response=True,
    )
    return found.get(entity_id, {}).get("items", [])


class Follower:
    """Reads the list when Home Assistant hears from it, while there is an entry on it to follow."""

    def __init__(self, hass: HomeAssistant, store: SwizzleData) -> None:
        self._hass = hass
        self._store = store
        self._list: str | None = None
        self._stops: list[CALLBACK_TYPE] = []
        self._reading = False
        self._again = False

    @callback
    def async_start(self) -> CALLBACK_TYPE:
        """Follow the list picked in Settings, whichever that is. Returns what stops it."""
        unsubscribe = async_dispatcher_connect(self._hass, SIGNAL_CHANGED, self._changed)
        self._changed()

        @callback
        def stop() -> None:
            unsubscribe()
            self._leave()
            self._list = None

        return stop

    @callback
    def _leave(self) -> None:
        for one in self._stops:
            one()
        self._stops = []

    @callback
    def _changed(self) -> None:
        if (picked := self._store.settings["shopping_list"]) == self._list:
            return
        self._leave()
        self._list = picked
        if picked is None:
            return
        # A tick and a new entry at once leave the number that is waiting as it was: then the state is
        # reported, not changed.
        self._stops = [
            async_track_state_change_event(self._hass, picked, self._heard),
            async_track_state_report_event(self._hass, picked, self._heard),
        ]
        self._heard()

    def _followed(self) -> list[str]:
        entries = self._store.data["list_entries"].values()
        return [one["id"] for one in entries if one["uid"] is not None and one["list"] == self._list]

    def _answers(self) -> bool:
        state = self._list and self._hass.states.get(self._list)
        return bool(state) and state.state not in (STATE_UNAVAILABLE, STATE_UNKNOWN)

    @callback
    def _heard(self, _event: Event[Any] | None = None) -> None:
        if self._reading:
            self._again = True
        elif self._followed() and self._answers():
            self._reading = True
            self._hass.async_create_task(self._read(), "swizzle shopping list")

    async def _read(self) -> None:
        try:
            while True:
                self._again = False
                await self._read_once()
                if not self._again:
                    return
        finally:
            self._reading = False

    async def _read_once(self) -> None:
        entity_id, followed = self._list, self._followed()
        if entity_id is None or not followed or not self._answers():
            return
        try:
            found = await async_read(self._hass, entity_id)
        except HomeAssistantError:
            return  # it is read again when Home Assistant hears from it
        # It can have gone silent, or another one can have been picked, while it was read.
        if self._list != entity_id or not self._answers():
            return
        by_id = {one["uid"]: one for one in found if one.get("uid")}
        if seen(self._store.data, followed, by_id, dt_util.utcnow()):
            self._store.async_changed()
