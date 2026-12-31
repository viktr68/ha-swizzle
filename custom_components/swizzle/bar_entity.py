"""A device for each bar, and what its entities have in common (SPEC §8d).

They go by the bar's id: one that is renamed keeps them, one that is put away has them unavailable, and one that
is deleted takes them with it.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable
from typing import TYPE_CHECKING

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity import Entity
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import slugify

from .const import DOMAIN, SIGNAL_CHANGED
from .storage import SwizzleData

if TYPE_CHECKING:
    from . import SwizzleConfigEntry


@callback
def async_keep_devices(hass: HomeAssistant, entry: SwizzleConfigEntry, store: SwizzleData) -> CALLBACK_TYPE:
    """A device for each bar, with its name, from now on. Call before the platforms are set up. Returns what stops it."""
    registry = dr.async_get(hass)

    @callback
    def sync() -> None:
        bars = store.data["bars"]
        for device in dr.async_entries_for_config_entry(registry, entry.entry_id):
            ours = {one[1] for one in device.identifiers if one[0] == DOMAIN}
            if entry.entry_id not in ours and ours.isdisjoint(bars):
                registry.async_remove_device(device.id)
        for bar in bars.values():
            registry.async_get_or_create(
                config_entry_id=entry.entry_id,
                identifiers={(DOMAIN, bar["id"])},
                name=bar["name"],
                entry_type=DeviceEntryType.SERVICE,
            )

    sync()
    return async_dispatcher_connect(hass, SIGNAL_CHANGED, sync)


@callback
def async_for_each_bar(
    hass: HomeAssistant,
    entry: SwizzleConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
    make: Callable[[SwizzleData, str], BarEntity],
) -> None:
    """One of these for each bar, also for those that are added later."""
    store = entry.runtime_data.store
    known: set[str] = set()

    @callback
    def sync() -> None:
        there = store.data["bars"]
        new = [bar_id for bar_id in there if bar_id not in known]
        known.intersection_update(there)
        known.update(new)
        if new:
            async_add_entities(make(store, bar_id) for bar_id in new)

    sync()
    entry.async_on_unload(async_dispatcher_connect(hass, SIGNAL_CHANGED, sync))


class BarEntity(Entity):
    """Something about one bar. It shows as little as it can: every user of the home can read it."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _platform: str
    _signals: Iterable[str] = (SIGNAL_CHANGED,)

    def __init__(self, store: SwizzleData, bar_id: str) -> None:
        self._store = store
        self._bar_id = bar_id
        self._attr_unique_id = f"{bar_id}_{self._attr_translation_key}"
        # The same in every language, but for the bar's own name.
        self.entity_id = f"{self._platform}.{DOMAIN}_{slugify(store.data['bars'][bar_id]['name'])}_{self._attr_translation_key}"
        self._attr_device_info = DeviceInfo(identifiers={(DOMAIN, bar_id)})

    @property
    def available(self) -> bool:
        bar = self._store.data["bars"].get(self._bar_id)
        return bar is not None and not bar["away"]

    async def async_added_to_hass(self) -> None:
        for signal in self._signals:
            self.async_on_remove(async_dispatcher_connect(self.hass, signal, self._changed))

    @callback
    def _changed(self) -> None:
        # One that is deleted is on its way out with its device.
        if self._bar_id in self._store.data["bars"]:
            self.async_write_ha_state()
