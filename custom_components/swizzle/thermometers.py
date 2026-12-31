"""The temperature sensors on the household's places (SPEC §6c): read here, and told to who follows them.

What they show is never stored, and is kept apart from the rest of Swizzle's data: it changes all the time.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, timedelta
from math import floor, isfinite

from homeassistant.components.sensor import SensorDeviceClass
from homeassistant.const import ATTR_DEVICE_CLASS, ATTR_UNIT_OF_MEASUREMENT, UnitOfTemperature
from homeassistant.core import Event, EventStateChangedData, HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.event import async_track_state_change_event, async_track_time_interval
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_conversion import TemperatureConverter

from .const import SIGNAL_CHANGED, SIGNAL_TEMPERATURES
from .messages import SwizzleError
from .records import Record
from .storage import SwizzleData

SILENT = timedelta(hours=24)  # not heard from for this long: an old figure is worse than none
LOOK_AGAIN = timedelta(minutes=10)  # a sensor that goes silent sends nothing to say so


def check(hass: HomeAssistant, entity_id: str) -> None:
    """Only a sensor that measures temperature can be picked."""
    state = hass.states.get(entity_id)
    if state is None or state.attributes.get(ATTR_DEVICE_CLASS) != SensorDeviceClass.TEMPERATURE:
        raise SwizzleError("not_a_thermometer")


def read(hass: HomeAssistant, entity_id: str, now: datetime) -> float | None:
    """What it shows, in °C whatever its own unit is. None: nothing that can be trusted."""
    state = hass.states.get(entity_id)
    unit = state.attributes.get(ATTR_UNIT_OF_MEASUREMENT) if state else None
    if state is None or unit not in TemperatureConverter.VALID_UNITS or now - state.last_reported > SILENT:
        return None
    try:
        shown = float(state.state)
    except ValueError:  # unknown or unavailable
        return None
    if not isfinite(shown):
        return None
    return round(TemperatureConverter.convert(shown, unit, UnitOfTemperature.CELSIUS), 1) + 0.0  # never -0.0


def shown(hass: HomeAssistant, celsius: float) -> str:
    """In whole degrees, in the unit Home Assistant uses. A half goes up, as in the panel."""
    unit = hass.config.units.temperature_unit
    there = TemperatureConverter.convert(celsius, UnitOfTemperature.CELSIUS, unit)
    return f"{floor(round(there, 6) + 0.5)} {unit}"


class Thermometers:
    """Keeps `store.temperatures` right, and says when it is another."""

    def __init__(self, hass: HomeAssistant, store: SwizzleData) -> None:
        self._hass = hass
        self._store = store
        self._followed: frozenset[str] = frozenset()
        self._unfollow: Callable[[], None] | None = None

    @callback
    def async_start(self) -> Callable[[], None]:
        stops = [
            async_dispatcher_connect(self._hass, SIGNAL_CHANGED, self._changed),
            async_track_time_interval(self._hass, self._look, LOOK_AGAIN),
        ]
        self._changed()

        @callback
        def stop() -> None:
            for one in stops:
                one()
            if self._unfollow:
                self._unfollow()

        return stop

    def _places(self) -> list[Record]:
        return [one for one in self._store.data["settings"]["locations"] if one.get("sensor")]

    @callback
    def _changed(self) -> None:
        """Another sensor may have been picked."""
        wanted = frozenset(one["sensor"] for one in self._places())
        if wanted != self._followed:
            if self._unfollow:
                self._unfollow()
            self._followed = wanted
            self._unfollow = async_track_state_change_event(self._hass, wanted, self._moved) if wanted else None
        self._look()

    @callback
    def _moved(self, _event: Event[EventStateChangedData]) -> None:
        self._look()

    @callback
    def _look(self, now: datetime | None = None) -> None:
        now = now or dt_util.utcnow()
        read_now = {one["id"]: read(self._hass, one["sensor"], now) for one in self._places()}
        found = {place_id: celsius for place_id, celsius in read_now.items() if celsius is not None}
        if found != self._store.temperatures:
            self._store.temperatures = found
            async_dispatcher_send(self._hass, SIGNAL_TEMPERATURES)
