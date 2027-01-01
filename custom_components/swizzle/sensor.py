"""What can be made, and what is running out, as sensors (SPEC §8)."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorEntity, SensorStateClass
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import SwizzleConfigEntry, can_make, catalog, fresh, serving
from .bar_entity import BarEntity, async_for_each_bar
from .const import DOMAIN, NAME, SIGNAL_CHANGED, SIGNAL_ORDERS, SIGNAL_TEMPERATURES
from .matching import SHORT, on_hand
from .naming import Names
from .storage import SwizzleData

# How many purchases to name: the attribute is for a glance, the panel has them all.
BEST_PURCHASES = 5


async def async_setup_entry(
    hass: HomeAssistant, entry: SwizzleConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Add the sensors."""
    store = entry.runtime_data.store
    kinds = (ReadySensor, OneShortSensor, LowSensor, OutSensor, PastBestSensor, TooWarmSensor)
    async_add_entities(kind(store, entry) for kind in kinds)
    async_for_each_bar(hass, entry, async_add_entities, OrdersWaitingSensor)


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

    @property
    def _names(self) -> Names:
        """In Home Assistant's language."""
        return Names(self._store.data, self.hass.config.language)


class ReadySensor(SwizzleSensor):
    """Drinks that can be made now, at one bar or more, also with a swap. Beer, wine and the like are
    not counted."""

    _attr_translation_key = "ready"
    _unrecorded_attributes = frozenset({"bars"})

    def _refresh(self) -> None:
        ready = {
            drink_id: at
            for drink_id, one in self._store.matches["drinks"].items()
            if not one["hidden"] and (at := can_make.places(self._store.matches, drink_id))
        }
        names, matches = self._names, self._store.matches

        def named(bar_id: str) -> list[tuple[str, str]]:
            """Names and ids, in the same order."""
            return sorted((names.drink(one), one) for one, at in ready.items() if any(o["bar_id"] == bar_id for o in at))

        def with_a_swap(bar_id: str) -> list[dict[str, Any]]:
            found = [
                {"drink": names.drink(drink_id), "swaps": swaps}
                for drink_id, at in ready.items()
                for one in at
                if one["bar_id"] == bar_id and (swaps := can_make.swaps(names, matches, one))
            ]
            return sorted(found, key=lambda one: one["drink"])

        self._attr_native_value = len(ready)
        self._attr_extra_state_attributes = {
            "bars": [
                {
                    "bar": self._store.data["bars"][bar_id]["name"],
                    "bar_id": bar_id,
                    "drinks": [name for name, _ in there],
                    "drink_ids": [drink_id for _, drink_id in there],
                    "with_a_swap": with_a_swap(bar_id),
                }
                for bar_id in matches["bars"]
                for there in [named(bar_id)]
            ]
        }


class OneShortSensor(SwizzleSensor):
    """Drinks one purchase away, and the best purchases."""

    _attr_translation_key = "one_short"
    _unrecorded_attributes = frozenset({"buy_next"})

    def _refresh(self) -> None:
        matches, versions = self._store.matches, {**catalog.VERSIONS, **self._store.data["versions"]}
        self._attr_native_value = sum(
            one["state"] == SHORT and one["short"] == 1 and not one["hidden"] and not can_make.places(matches, drink_id)
            for drink_id, one in matches["drinks"].items()
        )
        self._attr_extra_state_attributes = {
            "buy_next": [
                {
                    "buy": self._names.ingredient(one["ingredient_id"]),
                    "ingredient_id": one["ingredient_id"],
                    "drinks": sorted({self._names.drink(versions[vid]["drink_id"]) for vid in one["versions"]}),
                }
                for one in matches["buy_next"][:BEST_PURCHASES]
            ]
        }


class ItemsSensor(SwizzleSensor):
    """Items at the bars in use, with their bar; no bar for what they all share."""

    _unrecorded_attributes = frozenset({"items"})

    def _items(self) -> list[dict[str, Any]]:
        raise NotImplementedError

    def _told(self, items: list[dict[str, Any]]) -> list[dict[str, Any]]:
        bars = self._store.data["bars"]
        return [
            {
                "name": self._names.item(item),
                "bar": bars[item["bar_id"]]["name"] if item["bar_id"] else None,
                "item_id": item["id"],
            }
            for item in items
        ]

    def _refresh(self) -> None:
        items = self._items()
        self._attr_native_value = len(items)
        self._attr_extra_state_attributes = {"items": self._told(items)}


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


class PastBestSensor(ItemsSensor):
    """What is past its best, and what is close to it (SPEC §6b). A hint: it all still counts."""

    _attr_translation_key = "past_best"
    _unrecorded_attributes = frozenset({"items", "close"})

    def _refresh(self) -> None:
        said, items = self._store.fresh, self._store.data["items"]
        in_use = (None, *self._store.matches["bars"])

        def those(state: str) -> list[dict[str, Any]]:
            found = [items[one] for one, about in said.items() if about["state"] == state and items[one]["bar_id"] in in_use]
            found.sort(key=lambda item: said[item["id"]]["until"])
            return [{**told, "until": said[item["id"]]["until"]} for told, item in zip(self._told(found), found, strict=True)]

        past = those(fresh.PAST)
        self._attr_native_value = len(past)
        self._attr_extra_state_attributes = {"items": past, "close": those(fresh.CLOSE)}


class TooWarmSensor(ItemsSensor):
    """What is served as it is and stands too warm for that, by the sensor on its place (SPEC §6c). How warm
    isn't told: that is the other sensor's to say, and would write this one anew with every tenth."""

    _attr_translation_key = "too_warm"

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(self.hass, SIGNAL_TEMPERATURES, self._warmer_or_colder))

    @callback
    def _warmer_or_colder(self) -> None:
        before = self._attr_extra_state_attributes
        self._refresh()
        if self._attr_extra_state_attributes != before:
            self.async_write_ha_state()

    def _items(self) -> list[dict[str, Any]]:
        data, now = self._store.data, self._store.temperatures
        in_use = (None, *self._store.matches["bars"])

        def is_too_warm(item: dict[str, Any]) -> bool:
            if not item["serve"] or not on_hand(item) or item["bar_id"] not in in_use or item["location"] not in now:
                return False
            best = serving.best(data, item["ingredient_id"])
            return best is not None and serving.too_warm(best, now[item["location"]])

        return [one for one in data["items"].values() if is_too_warm(one)]

    def _told(self, items: list[dict[str, Any]]) -> list[dict[str, Any]]:
        places = {one["id"]: one["name"] for one in self._store.data["settings"]["locations"]}
        return [{**told, "place": places[item["location"]]} for told, item in zip(super()._told(items), items, strict=True)]


class OrdersWaitingSensor(BarEntity, SensorEntity):
    """How many orders wait at a bar (SPEC §8d). Only that: a read-only user can read this, and doesn't see the queue."""

    _platform = "sensor"
    _attr_translation_key = "orders_waiting"
    _attr_state_class = SensorStateClass.MEASUREMENT
    _signals = (SIGNAL_CHANGED, SIGNAL_ORDERS)

    @property
    def native_value(self) -> int:
        return sum(one.bar_id == self._bar_id for one in self._store.orders.waiting())
