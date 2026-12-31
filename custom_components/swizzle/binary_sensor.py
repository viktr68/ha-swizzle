"""Whether a bar's guest page is live (SPEC §8d)."""

from __future__ import annotations

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import SwizzleConfigEntry
from .bar_entity import BarEntity, async_for_each_bar
from .guest import KEY


async def async_setup_entry(
    hass: HomeAssistant, entry: SwizzleConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """One for each bar."""
    async_for_each_bar(hass, entry, async_add_entities, GuestPageSensor)


class GuestPageSensor(BarEntity, BinarySensorEntity):
    """On or off, and nothing more: whoever can read this could hand on an address or a code."""

    _platform = "binary_sensor"
    _attr_translation_key = "guest_page"

    @property
    def is_on(self) -> bool:
        pages = self.hass.data.get(KEY)
        return pages is not None and pages.running(self._bar_id) is not None
