"""Setup, unload and panel tests."""

from __future__ import annotations

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL, DATA_PANELS
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant

from custom_components.swizzle.const import PANEL_URL_PATH


async def test_setup_registers_panel(hass: HomeAssistant, loaded_entry) -> None:
    assert loaded_entry.state is ConfigEntryState.LOADED
    panel = hass.data[DATA_PANELS][PANEL_URL_PATH]
    assert panel.sidebar_title == "Swizzle"
    assert panel.sidebar_icon == "mdi:glass-cocktail"
    assert panel.require_admin is False
    assert panel.config["_panel_custom"]["name"] == "swizzle-panel"
    module_url = panel.config["_panel_custom"]["module_url"]
    assert module_url.startswith("/swizzle_static/swizzle-panel.js?v=")
    assert len(module_url.split("?v=")[1]) == 12


async def test_panel_files_are_served(hass: HomeAssistant, hass_client, loaded_entry) -> None:
    client = await hass_client()
    module_url = hass.data[DATA_PANELS][PANEL_URL_PATH].config["_panel_custom"]["module_url"]
    for url in (module_url, "/swizzle_static/languages/panel-sv.js"):
        response = await client.get(url)
        assert response.status == 200, url
        assert "javascript" in response.headers["Content-Type"]


def _cards(hass: HomeAssistant) -> list[str]:
    return [url for url in hass.data[DATA_EXTRA_MODULE_URL].urls if url.startswith("/swizzle_static/swizzle-card.js?v=")]


async def test_the_cards_need_no_resource(hass: HomeAssistant, hass_client, loaded_entry) -> None:
    """Every page loads them by itself, while Swizzle is there (SPEC §7a)."""
    (url,) = _cards(hass)
    response = await (await hass_client()).get(url)
    assert response.status == 200
    source = await response.text()
    assert all(f"swizzle-{card}-card" in source for card in ("tonight", "bar", "drink"))
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    assert _cards(hass) == []


async def test_unload_removes_panel(hass: HomeAssistant, loaded_entry) -> None:
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    await hass.async_block_till_done()
    assert loaded_entry.state is ConfigEntryState.NOT_LOADED
    assert PANEL_URL_PATH not in hass.data[DATA_PANELS]

    # And it comes back when set up again.
    assert await hass.config_entries.async_setup(loaded_entry.entry_id)
    await hass.async_block_till_done()
    assert PANEL_URL_PATH in hass.data[DATA_PANELS]
