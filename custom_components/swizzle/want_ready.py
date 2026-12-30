"""The event `swizzle_want_ready`: a drink on the Want to make list can be made now (SPEC §7c, §8)."""

from __future__ import annotations

from datetime import datetime

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.event import async_call_later

from . import catalog
from .const import EVENT_WANT_READY, SIGNAL_CHANGED
from .matching import READY
from .storage import SwizzleData

# Wait for the bar to settle: a slip of the thumb and its undo (which the panel offers for 6
# seconds), or a bag of shopping put in one by one, are one change.
SETTLE = 10  # seconds


class WantReady:
    """Tells when a wanted drink goes from ready nowhere to ready at a bar.

    What was ready when Home Assistant started is not news, and neither is a drink that could be
    made already when it was put on the list.
    """

    def __init__(self, hass: HomeAssistant, store: SwizzleData) -> None:
        self._hass = hass
        self._store = store
        self._ready = self._now()
        self._timer: CALLBACK_TYPE | None = None

    @callback
    def async_start(self) -> CALLBACK_TYPE:
        """Follow the bar. Returns what stops it."""
        unsubscribe = async_dispatcher_connect(self._hass, SIGNAL_CHANGED, self._changed)

        @callback
        def stop() -> None:
            unsubscribe()
            self._cancel()

        return stop

    def _now(self) -> set[str]:
        return {drink_id for drink_id, one in self._store.matches["drinks"].items() if one["state"] == READY}

    @callback
    def _cancel(self) -> None:
        if self._timer is not None:
            self._timer()
            self._timer = None

    @callback
    def _changed(self) -> None:
        self._cancel()
        self._timer = async_call_later(self._hass, SETTLE, self._settled)

    @callback
    def _settled(self, _now: datetime) -> None:
        self._timer = None
        before, self._ready = self._ready, self._now()
        data, matches = self._store.data, self._store.matches
        names = catalog.names_for(self._hass.config.language)["drinks"]
        for want in data["wants"].values():
            drink_id = want["drink_id"]
            if want["done_on"] or drink_id is None or drink_id in before or drink_id not in self._ready:
                continue
            self._hass.bus.async_fire(
                EVENT_WANT_READY,
                {
                    "drink_id": drink_id,
                    "drink": names.get(drink_id) or data["drinks"][drink_id]["name"],
                    "bars": [
                        {"bar_id": one["bar_id"], "bar": data["bars"][one["bar_id"]]["name"]}
                        for one in matches["drinks"][drink_id]["at"]
                    ],
                },
            )
