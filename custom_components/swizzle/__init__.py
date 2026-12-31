"""Swizzle: home bar, recipes and drink log for Home Assistant."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
import hashlib
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_track_time_change, async_track_time_interval
from homeassistant.helpers.typing import ConfigType
from homeassistant.util import dt as dt_util

from . import bought, evenings, guest, guest_menu, happenings, incoming, orders, outgoing, phones, photos, services, spoken, tags, thermometers, websocket_api
from .bar_entity import async_keep_devices
from .const import (
    CARD_FILENAME,
    DOMAIN,
    PANEL_COMPONENT,
    PANEL_FILENAME,
    PANEL_ICON,
    PANEL_STATIC_URL,
    PANEL_TITLE,
    PANEL_URL_PATH,
)
from .storage import SwizzleData
from .want_ready import WantReady

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

PLATFORMS = (Platform.BINARY_SENSOR, Platform.SENSOR, Platform.SWITCH)

FRONTEND_DIR = Path(__file__).parent / "frontend"


@dataclass
class SwizzleRuntime:
    """What a loaded entry holds."""

    store: SwizzleData


type SwizzleConfigEntry = ConfigEntry[SwizzleRuntime]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register things that live for the whole HA run (no way to remove them)."""
    websocket_api.async_register(hass)
    photos.async_register(hass)
    outgoing.async_register(hass)
    incoming.async_register(hass)
    guest.async_register_views(hass)
    orders.async_register(hass)
    await spoken.async_load(hass)
    services.async_register(hass)
    await hass.http.async_register_static_paths(
        [StaticPathConfig(PANEL_STATIC_URL, str(FRONTEND_DIR), cache_headers=False)]
    )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: SwizzleConfigEntry) -> bool:
    """Load the store and show the panel."""
    store = SwizzleData(hass)
    await store.async_load()
    entry.runtime_data = SwizzleRuntime(store=store)
    entry.async_on_unload(WantReady(hass, store).async_start())
    entry.async_on_unload(thermometers.Thermometers(hass, store).async_start())
    # Before the guest pages, so that it is stopped after them: what they leave is cleared from the phones.
    entry.async_on_unload(phones.OrderNotices(hass, store).async_start())
    # The guest pages, those that are still on after a restart (SPEC §7b).
    entry.async_on_unload(await guest.GuestPages(hass, guest_menu.DrinkMenu(store)).async_start())
    entry.async_on_unload(tags.async_listen(hass, store))
    entry.async_on_unload(bought.Follower(hass, store).async_start())
    if evenings.close(store.data, dt_util.utcnow()):
        store.async_changed()
    # Only now, so that what was so already is no news.
    entry.async_on_unload(happenings.Watch(hass, store).async_start())
    entry.async_on_unload(async_keep_devices(hass, entry, store))

    @callback
    def sweep(_now: datetime | None = None) -> None:
        """Uploads that were never put anywhere."""
        if store.async_sweep_photos():
            store.async_changed()

    sweep()
    entry.async_on_unload(async_track_time_interval(hass, sweep, timedelta(days=1)))

    @callback
    def new_day(_now: datetime) -> None:
        store.async_new_day()

    entry.async_on_unload(async_track_time_change(hass, new_day, hour=0, minute=0, second=0))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name=PANEL_COMPONENT,
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        module_url=await _url(hass, PANEL_FILENAME),
        require_admin=False,
        config={},
    )
    # The dashboard cards, without anyone having to add a resource.
    cards = await _url(hass, CARD_FILENAME)
    frontend.add_extra_js_url(hass, cards)
    entry.async_on_unload(lambda: frontend.remove_extra_js_url(hass, cards))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: SwizzleConfigEntry) -> bool:
    """Save, then remove the entities and the panel."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    store = entry.runtime_data.store
    for look in store.looks.values():
        look.close()
    store.looks.clear()
    await store.async_flush()
    frontend.async_remove_panel(hass, PANEL_URL_PATH)
    return True


async def _url(hass: HomeAssistant, filename: str) -> str:
    """A bundle's address. It ends in a hash of the file, so browsers fetch it again whenever it changes."""

    def read() -> str:
        return hashlib.sha256((FRONTEND_DIR / filename).read_bytes()).hexdigest()[:12]

    return f"{PANEL_STATIC_URL}/{filename}?v={await hass.async_add_executor_job(read)}"
