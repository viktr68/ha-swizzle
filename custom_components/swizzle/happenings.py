"""What happens in the evening, told to Swizzle's own triggers and to the phones (SPEC §8d).

It goes round inside Swizzle and nowhere else: nothing here is an event in Home Assistant. A guest's name is
never in it. What was so already when Home Assistant started, or came along in a file, is no news.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.event import async_call_later, async_track_point_in_utc_time
from homeassistant.util import dt as dt_util

from . import evenings, fresh
from .const import SETTLE, SIGNAL_CHANGED, SIGNAL_HAPPENED, SIGNAL_REPLACED
from .matching import WATER, on_hand
from .naming import Names
from .orders import Order
from .records import Record
from .recipes import version

if TYPE_CHECKING:
    from .storage import SwizzleData

ORDER_RECEIVED = "order_received"
EVENING_STARTED = "evening_started"
EVENING_ENDED = "evening_ended"
RAN_OUT = "ran_out"
CLOSE_TO_BEST_BEFORE = "close_to_best_before"


@callback
def _tell(store: SwizzleData, what: str, told: Record) -> None:
    async_dispatcher_send(store.hass, SIGNAL_HAPPENED.format(what), told)


def _bar(store: SwizzleData, bar_id: str | None) -> Record:
    """Its id and name; none of either when all bars share it, or when the bar is deleted."""
    return {"bar_id": bar_id, "bar": store.data["bars"][bar_id]["name"] if bar_id else None}


@callback
def order_received(store: SwizzleData, order: Order) -> None:
    """What was asked for, never by whom. Nor which version: its name can be a person's (SPEC §7b)."""
    names = Names(store.data, store.hass.config.language)
    told: Record = {**dict.fromkeys(("drink_id", "drink", "item_id", "item")), "water": order.entry_id == WATER}
    if order.key == "version_id":
        told["drink_id"] = version(store.data, order.entry_id)["drink_id"]
        told["drink"] = names.drink(told["drink_id"])
    elif order.key == "item_id":
        told |= {"item_id": order.entry_id, "item": names.item(store.data["items"][order.entry_id])}
    _tell(store, ORDER_RECEIVED, {**told, **_bar(store, order.bar_id)})


@callback
def _evening(store: SwizzleData, what: str, evening: Record) -> None:
    _tell(store, what, {"evening_id": evening["id"], "name": evening["name"], **_bar(store, evening["bar_id"])})


@callback
def evening_started(store: SwizzleData, evening: Record) -> None:
    _evening(store, EVENING_STARTED, evening)


@callback
def evening_ended(store: SwizzleData, evening: Record) -> None:
    _evening(store, EVENING_ENDED, evening)


@callback
def end_evening(store: SwizzleData, evening_id: str) -> Record:
    """Somebody ends it now. The caller saves."""
    now = dt_util.utcnow()
    was_on = (there := store.data["evenings"].get(evening_id)) is not None and evenings.is_on(there, now)
    evening = evenings.end(store.data, evening_id, now)
    if was_on:
        evening_ended(store, evening)
    return evening


class Watch:
    """Sees what nobody does by hand in so many words: that something ran out, comes close to its last good
    day, or that an evening nobody ended is over."""

    def __init__(self, hass: HomeAssistant, store: SwizzleData) -> None:
        self._hass = hass
        self._store = store
        self._out = self._out_now()
        self._close = set(self._close_now())
        self._settling: CALLBACK_TYPE | None = None
        self._evening: CALLBACK_TYPE | None = None

    @callback
    def async_start(self) -> CALLBACK_TYPE:
        """Returns what stops it."""
        stops = [
            async_dispatcher_connect(self._hass, SIGNAL_CHANGED, self._changed),
            async_dispatcher_connect(self._hass, SIGNAL_REPLACED, self._replaced),
        ]
        self._wait_for_the_evening()

        @callback
        def stop() -> None:
            for one in (*stops, self._settling, self._evening):
                if one is not None:
                    one()

        return stop

    @callback
    def _replaced(self) -> None:
        """A file was put in. What it says was so already where it comes from."""
        self._out, self._close = self._out_now(), set(self._close_now())

    @callback
    def _changed(self) -> None:
        self._wait_for_the_evening()
        if self._settling is not None:
            self._settling()
        self._settling = async_call_later(self._hass, SETTLE, self._settled)

    @callback
    def _settled(self, _now: datetime) -> None:
        self._settling = None
        self._look_what_is_out()
        self._look_what_is_close()

    # --- Out ---

    def _out_now(self) -> set[str]:
        """At every bar, also one that is put away, so that bringing it back is no news."""
        return {one["id"] for one in self._store.data["items"].values() if not on_hand(one)}

    def _look_what_is_out(self) -> None:
        before, self._out = self._out, self._out_now()
        items, names = self._store.data["items"], Names(self._store.data, self._hass.config.language)
        # As the sensor counts it: at the bars in use, and not while there is a spare.
        for item in [items[one["item_id"]] for one in self._store.matches["out"] if one["item_id"] not in before]:
            what = {"item_id": item["id"], "item": names.item(item)}
            of = {"ingredient_id": item["ingredient_id"], "ingredient": names.ingredient(item["ingredient_id"])}
            _tell(self._store, RAN_OUT, {**what, **of, **_bar(self._store, item["bar_id"])})

    # --- Close to its last good day ---

    def _close_now(self) -> dict[tuple[str | None, ...], Record]:
        """What is close to its last good day or past it, by the purchase or opening it is about. Also what is
        marked out and what is at a bar that is put away: neither is news when it is back."""
        data, today = self._store.data, dt_util.now().date()
        found = {}
        for item in data["items"].values():
            said = fresh.of(data, {**item, "status": "have"}, today)
            if said and said["state"] is not None:
                found[(item["id"], item["bought_on"], item["opened_on"], item["best_before"])] = {**said, "item": item}
        return found

    def _look_what_is_close(self) -> None:
        before, now = self._close, self._close_now()
        # Nothing is told twice, also when a day was corrected and put right again.
        there = self._store.data["items"]
        self._close = {one for one in before if one[0] in there} | set(now)
        names, in_use = Names(self._store.data, self._hass.config.language), (None, *self._store.matches["bars"])
        for key, said in now.items():
            item = said["item"]
            if key in before or said["state"] != fresh.CLOSE or item["status"] == "out" or item["bar_id"] not in in_use:
                continue
            what = {"item_id": item["id"], "item": names.item(item), "until": said["until"]}
            _tell(self._store, CLOSE_TO_BEST_BEFORE, {**what, **_bar(self._store, item["bar_id"])})

    # --- An evening nobody ended ---

    @callback
    def _wait_for_the_evening(self) -> None:
        if self._evening is not None:
            self._evening()
            self._evening = None
        now = dt_util.utcnow()
        if ends := [evenings.over(one) for one in self._store.data["evenings"].values() if evenings.is_on(one, now)]:
            self._evening = async_track_point_in_utc_time(self._hass, self._evening_is_over, min(ends))

    @callback
    def _evening_is_over(self, _now: datetime) -> None:
        self._evening = None
        self._store.async_close_evenings()
