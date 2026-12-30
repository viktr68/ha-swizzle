"""Swizzle's data store: one schema-versioned JSON file (SPEC §3)."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util.unit_system import US_CUSTOMARY_SYSTEM

from . import bars, matching
from .const import (
    COLLECTIONS,
    SIGNAL_CHANGED,
    STORAGE_KEY,
    STORAGE_MINOR_VERSION,
    STORAGE_VERSION,
)

SAVE_DELAY = 2  # seconds; batches bursts of edits into one write


def empty_data() -> dict[str, Any]:
    """Return the shape of a fresh store."""
    data: dict[str, Any] = {name: {} for name in COLLECTIONS}
    data["settings"] = {}
    return data


class SwizzleStore(Store[dict[str, Any]]):
    """Store with Swizzle's migrations.

    Bump STORAGE_MINOR_VERSION for additive changes (new keys, new collections)
    and STORAGE_VERSION for breaking ones. Every step is applied in order, so a
    file from any older version reaches the current shape.
    """

    async def _async_migrate_func(
        self,
        old_major_version: int,
        old_minor_version: int,
        old_data: dict[str, Any],
    ) -> dict[str, Any]:
        data = dict(old_data)
        if old_major_version == 1:
            # Every minor step: make sure every collection and settings exist.
            for name, empty in empty_data().items():
                data.setdefault(name, empty)
            if old_minor_version < 3:
                for item in data["items"].values():
                    item.setdefault("glass", None)
                    item.setdefault("glass_text", None)
                for ingredient in data["ingredients"].values():
                    ingredient.setdefault("glass", None)
            if old_minor_version < 5:
                for drink in data["drinks"].values():
                    drink.setdefault("occasions", [])
        return data


class SwizzleData:
    """In-memory copy of the store, saved back with a short delay."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        self._store = SwizzleStore(
            hass,
            STORAGE_VERSION,
            STORAGE_KEY,
            minor_version=STORAGE_MINOR_VERSION,
            atomic_writes=True,
        )
        self.data: dict[str, Any] = {}
        self._matches: dict[str, Any] | None = None

    async def async_load(self) -> None:
        """Load from disk, creating a fresh store on first run."""
        stored = await self._store.async_load()
        self.data = empty_data() if stored is None else stored
        # A home always has a bar, also one whose store is older than bars.
        if bars.ensure_start(self.data, self._hass.config.language) or stored is None:
            await self._store.async_save(self.data)

    @property
    def settings(self) -> dict[str, Any]:
        """The settings, with what isn't chosen yet taken from Home Assistant (SPEC §9)."""
        us = self._hass.config.units is US_CUSTOMARY_SYSTEM
        return {"units": "oz" if us else "ml", **self.data["settings"]}

    @property
    def matches(self) -> dict[str, Any]:
        """What can be made (matching.py), worked out once after each change."""
        if self._matches is None:
            self._matches = matching.matches(self.data)
        return self._matches

    @callback
    def async_changed(self) -> None:
        """Save soon and tell the open panels; call after any change to self.data."""
        self._matches = None
        self._store.async_delay_save(lambda: self.data, SAVE_DELAY)
        async_dispatcher_send(self._hass, SIGNAL_CHANGED)

    async def async_flush(self) -> None:
        """Write now, e.g. before unloading, so nothing waits on the delay."""
        await self._store.async_save(self.data)
