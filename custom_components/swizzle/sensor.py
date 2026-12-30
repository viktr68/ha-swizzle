"""What can be made, and what is running out, as sensors (SPEC §8)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorEntity, SensorStateClass
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import SwizzleConfigEntry, catalog
from .const import DOMAIN, NAME, SIGNAL_CHANGED
from .matching import READY, SHORT
from .storage import SwizzleData

# How many purchases to name: the attribute is for a glance, the panel has them all.
BEST_PURCHASES = 5


async def async_setup_entry(
    hass: HomeAssistant, entry: SwizzleConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Add the sensors. Past its best comes with the freshness windows (Phase 6)."""
    store = entry.runtime_data.store
    async_add_entities(kind(store, entry) for kind in (ReadySensor, OneShortSensor, LowSensor, OutSensor))


class SwizzleSensor(SensorEntity):
    """A count, with what is counted in its attributes. History keeps only the count."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, store: SwizzleData, entry: SwizzleConfigEntry) -> None:
        key = self._attr_translation_key
        self._store = store
        self._attr_unique_id = f"{entry.entry_id}_{key}"
        # The same id in every language, so an automation can be shared.
        self.entity_id = f"sensor.{DOMAIN}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)}, name=NAME, entry_type=DeviceEntryType.SERVICE
        )

    async def async_added_to_hass(self) -> None:
        """Follow every change."""
        self.async_on_remove(async_dispatcher_connect(self.hass, SIGNAL_CHANGED, self._changed))
        self._refresh()

    @callback
    def _changed(self) -> None:
        self._refresh()
        self.async_write_ha_state()

    def _refresh(self) -> None:
        raise NotImplementedError

    # --- Names, in Home Assistant's language ---

    @property
    def _names(self) -> dict[str, Any]:
        return catalog.names_for(self.hass.config.language)

    def _drink(self, drink_id: str) -> str:
        return self._names["drinks"].get(drink_id) or self._store.data["drinks"][drink_id]["name"]

    def _ingredient(self, ingredient_id: str) -> str:
        return self._names["ingredients"].get(ingredient_id) or self._store.data["ingredients"][ingredient_id]["name"]


class ReadySensor(SwizzleSensor):
    """Drinks that can be made now, at one bar or more. Beer, wine and the like are not counted."""

    _attr_translation_key = "ready"
    _unrecorded_attributes = frozenset({"bars"})

    def _refresh(self) -> None:
        ready = {
            drink_id: one["at"]
            for drink_id, one in self._store.matches["drinks"].items()
            if one["state"] == READY and not one["hidden"]
        }
        self._attr_native_value = len(ready)
        self._attr_extra_state_attributes = {
            "bars": [
                {
                    "bar": self._store.data["bars"][bar_id]["name"],
                    "drinks": sorted(
                        self._drink(drink_id) for drink_id, at in ready.items() if any(o["bar_id"] == bar_id for o in at)
                    ),
                }
                for bar_id in self._store.matches["bars"]
            ]
        }


class OneShortSensor(SwizzleSensor):
    """Drinks one purchase away, and the best purchases."""

    _attr_translation_key = "one_short"
    _unrecorded_attributes = frozenset({"buy_next"})

    def _refresh(self) -> None:
        matches, versions = self._store.matches, {**catalog.VERSIONS, **self._store.data["versions"]}
        self._attr_native_value = sum(
            one["state"] == SHORT and one["short"] == 1 and not one["hidden"] for one in matches["drinks"].values()
        )
        self._attr_extra_state_attributes = {
            "buy_next": [
                {
                    "buy": self._ingredient(one["ingredient_id"]),
                    "drinks": sorted({self._drink(versions[vid]["drink_id"]) for vid in one["versions"]}),
                }
                for one in matches["buy_next"][:BEST_PURCHASES]
            ]
        }


class ItemsSensor(SwizzleSensor):
    """Items at the bars in use, with their bar; no bar for what they all share."""

    _unrecorded_attributes = frozenset({"items"})

    def _items(self) -> list[dict[str, Any]]:
        raise NotImplementedError

    def _refresh(self) -> None:
        items, bars = self._items(), self._store.data["bars"]
        self._attr_native_value = len(items)
        self._attr_extra_state_attributes = {
            "items": [
                {
                    "name": item["label"] or self._ingredient(item["ingredient_id"]),
                    "bar": bars[item["bar_id"]]["name"] if item["bar_id"] else None,
                }
                for item in items
            ]
        }


class LowSensor(ItemsSensor):
    """What is running low."""

    _attr_translation_key = "low"

    def _items(self) -> list[dict[str, Any]]:
        in_use = (None, *self._store.matches["bars"])
        return [i for i in self._store.data["items"].values() if i["status"] == "low" and i["bar_id"] in in_use]


class OutSensor(ItemsSensor):
    """What is used up, as in Shopping: with a spare left it isn't."""

    _attr_translation_key = "out"

    def _items(self) -> list[dict[str, Any]]:
        return [self._store.data["items"][one["item_id"]] for one in self._store.matches["out"]]
