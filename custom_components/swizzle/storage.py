"""Swizzle's data store: one schema-versioned JSON file (SPEC §3)."""

from __future__ import annotations

from datetime import date
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_system import US_CUSTOMARY_SYSTEM

from . import amounts, bars, bought, evenings, fresh, happenings, matching, photos, pours
from .const import (
    COLLECTIONS,
    SIGNAL_CHANGED,
    SIGNAL_ORDERS,
    STORAGE_KEY,
    STORAGE_MINOR_VERSION,
    STORAGE_VERSION,
)
from .orders import Orders
from .tags import tidy

SAVE_DELAY = 2  # seconds; batches bursts of edits into one write


def empty_data() -> dict[str, Any]:
    """Return the shape of a fresh store."""
    data: dict[str, Any] = {name: {} for name in COLLECTIONS}
    data["favourites"] = {}  # by user: the ids of versions of drinks
    data["settings"] = {}
    data["tag_links"] = {}  # by the id of one of Home Assistant's tags: what it is on (tags.py)
    data["list_entries"] = {}  # by id: what Swizzle put on the to-do list, while it is followed (bought.py)
    data["guest_pages"] = {}  # by bar: those that are on (guest.py); never sent, told or exported (SPEC §7b)
    return data


def fill_in(data: dict[str, Any]) -> bool:
    """Put in what is new and starts out empty, whatever version the data says it is. True when there was any.

    Also done each time the store is loaded, so that it doesn't matter in which order versions that were made
    side by side reach a home: one that was at 16 already when 15 came gets what is new in 15 all the same."""
    new = [name for name in empty_data() if name not in data]
    data |= {name: empty for name, empty in empty_data().items() if name in new}
    old = [one for one in data["evenings"].values() if "serves" not in one]  # 15
    for evening in old:
        evening["serves"] = []
    placed = bars.fill_in(data)  # 16
    return bool(new or old or placed)


def upgrade(data: dict[str, Any], old_minor_version: int) -> dict[str, Any]:
    """Every step from an older minor version to the present one, in order. For the store, and for a
    file that is imported (SPEC §11a)."""
    # Every minor step: make sure every collection and settings exist.
    fill_in(data)
    if old_minor_version < 3:
        for item in data["items"].values():
            item.setdefault("glass", None)
            item.setdefault("glass_text", None)
        for ingredient in data["ingredients"].values():
            ingredient.setdefault("glass", None)
    if old_minor_version < 5:
        for drink in data["drinks"].values():
            drink.setdefault("occasions", [])
    if old_minor_version < 6:
        for item in data["items"].values():
            for key in ("size_ml", "remaining_ml", "empty_g", "full_g", "amount_at"):
                item.setdefault(key, None)
            item.setdefault("photo_ids", [])
        for ingredient in data["ingredients"].values():
            ingredient.setdefault("density", None)
        for drink in data["drinks"].values():
            drink.setdefault("photo_ids", [])
    if old_minor_version < 7:
        for item in data["items"].values():
            item.setdefault("not_first", False)
        for ingredient in data["ingredients"].values():
            ingredient.setdefault("flavoured", False)
            ingredient.setdefault("fresh_days", None)
            ingredient.setdefault("substitutes", [])
        for version in data["versions"].values():
            version.setdefault("photo_ids", [])
    if old_minor_version < 8:
        for name in ("items", "drinks"):
            for record in data[name].values():
                record.setdefault("off_menu", False)
        for pour in data["pours"].values():
            pour.setdefault("evening_id", None)
    if old_minor_version < 11:
        _to_a_page_for_each_bar(data)
    if old_minor_version < 12:
        for ingredient in data["ingredients"].values():
            ingredient.setdefault("photo_ids", [])
    if old_minor_version < 14:
        for pour in data["pours"].values():
            pour.setdefault("batch_id", None)
            pour.setdefault("batch_at", None)
    if old_minor_version < 18:
        pours.favourites_by_version(data)
    if old_minor_version < 19:
        for drink in data["drinks"].values():
            drink.setdefault("origins", [])
    if old_minor_version < 20:
        for item in data["items"].values():
            item.setdefault("unmixed", False)
            item.setdefault("ways", None)
    if old_minor_version < 21:
        for item in data["items"].values():
            item.setdefault("homemade", False)
        for ingredient in data["ingredients"].values():
            ingredient.setdefault("homemade", None)
    return data


def _to_a_page_for_each_bar(data: dict[str, Any]) -> None:
    """Until minor version 10 there was one guest page, and neither a menu nor a blind test had a bar."""
    data["guest_pages"] = {}
    used = [bar_id for bar_id, bar in data["bars"].items() if not bar.get("away")]
    page = data.pop("guest_page", None)
    options = page.get("options") if isinstance(page, dict) else None
    # One that is on while Swizzle is updated goes on as it was, with the same link.
    if isinstance(options, dict) and options.get("bar_id") in used:
        page["options"] = {"orders": False, "blind": False, "vitola": False, **options}
        data["guest_pages"][options["bar_id"]] = page
    else:
        page = None
    for menu in data["menus"].values():
        menu.setdefault("bar_id", None)
    # So does a blind test that is on that page, or could still come up on one.
    held_at = page["options"]["bar_id"] if page else next(iter(used), None)
    for test in data["blind_tests"].values():
        over = test.get("revealed_at")
        test.setdefault("bar_id", held_at if not over or (page and over >= str(page.get("started_at"))) else None)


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
        return upgrade(data, old_minor_version) if old_major_version == 1 else data


class SwizzleData:
    """In-memory copy of the store, saved back with a short delay."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = SwizzleStore(
            hass,
            STORAGE_VERSION,
            STORAGE_KEY,
            minor_version=STORAGE_MINOR_VERSION,
            atomic_writes=True,
        )
        self.data: dict[str, Any] = {}
        self._matches: dict[str, Any] | None = None
        self._day: date | None = None  # the day they were worked out
        self.looks: dict[str, Any] = {}  # files that were looked at and may be imported (incoming.py)
        self.temperatures: dict[str, float] = {}  # in °C, by place (thermometers.py); never kept in the file
        self.made: dict[str, dict[str, Any]] = {}  # what was just made at home, to undo it (homemade.py); never kept
        self.orders = Orders()  # what guests asked for (orders.py); never kept in the file

    async def async_load(self) -> None:
        """Load from disk, creating a fresh store on first run."""
        stored = await self._store.async_load()
        self.data = empty_data() if stored is None else stored
        filled = fill_in(self.data)
        # A home always has a bar, also one whose store is older than bars.
        if bars.ensure_start(self.data, self.hass.config.language) or filled or stored is None:
            await self._store.async_save(self.data)

    @property
    def settings(self) -> dict[str, Any]:
        """The settings, with what isn't chosen yet taken from Home Assistant (SPEC §9)."""
        us = self.hass.config.units is US_CUSTOMARY_SYSTEM
        chosen = self.data["settings"]
        return {
            "units": "oz" if us else "ml",
            "weights": "oz" if us else "g",
            "scale": None,
            "shopping_list": None,  # a to-do list in Home Assistant, by entity id (SPEC §8a)
            "shopping_low": False,  # whether what runs low is offered for it too, not only what is out
            "order_phones": [],  # the phones that are told of each order (SPEC §8d)
            **chosen,
            "glass_ml": {**pours.GLASS_ML, **chosen.get("glass_ml", {})},
        }

    @property
    def weighing(self) -> dict[str, Any]:
        """What the panel says next to a bottle that can be weighed."""
        return amounts.for_panel(self.data)

    @property
    def matches(self) -> dict[str, Any]:
        """What can be made (matching.py), worked out once after each change, and each day."""
        today = dt_util.now().date()
        if self._matches is None or self._day != today:
            self._matches, self._day = matching.matches(self.data, today), today
        return self._matches

    @property
    def fresh(self) -> dict[str, Any]:
        """What is past its best or close to it, and how long things keep (SPEC §6b)."""
        return fresh.everything(self.data, dt_util.now().date())

    @callback
    def async_changed(self, *, bar: bool = True) -> None:
        """Save soon and tell the open panels; call after any change to self.data. `bar=False`: it was
        nothing that what can be made depends on, so that needn't be worked out again."""
        if bar:
            self._matches = None
        if self.data["tag_links"]:
            tidy(self.data)
        if self.data["list_entries"]:
            bought.tidy(self.data, dt_util.utcnow())
        # What was asked for goes with its page, however that ended.
        if self.orders.keep(self.data["guest_pages"]):
            self.async_orders_changed()
        if self.data["photos"]:
            self.async_sweep_photos()
        self._store.async_delay_save(lambda: self.data, SAVE_DELAY)
        async_dispatcher_send(self.hass, SIGNAL_CHANGED)

    @callback
    def async_orders_changed(self) -> None:
        """Tell the open panels that there is something else in the queue. Nothing is saved."""
        async_dispatcher_send(self.hass, SIGNAL_ORDERS)

    @callback
    def async_new_day(self) -> None:
        """Nothing was changed, but what is past its best may be another answer now."""
        forgot = bought.tidy(self.data, dt_util.utcnow())
        if self.async_close_evenings():
            return
        if forgot:
            self.async_changed()
        else:
            async_dispatcher_send(self.hass, SIGNAL_CHANGED)

    @callback
    def async_close_evenings(self) -> bool:
        """End the evenings that nobody ended, and tell of it. True when there were any."""
        if not (ended := evenings.close(self.data, dt_util.utcnow())):
            return False
        for evening in ended:
            happenings.evening_ended(self, evening)
        self.async_changed()
        return True

    @callback
    def async_sweep_photos(self) -> bool:
        """Delete the photos nothing refers to any more. True when there were any."""
        if not (gone := photos.sweep(self.data, dt_util.utcnow())):
            return False
        self.hass.async_add_executor_job(photos.remove_files, photos.directory(self.hass), gone)
        return True

    async def async_flush(self) -> None:
        """Write now, e.g. before unloading, so nothing waits on the delay."""
        await self._store.async_save(self.data)
