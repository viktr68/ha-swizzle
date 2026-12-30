"""Store tests: first run, persistence, migrations."""

from __future__ import annotations

from typing import Any

from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_fire_time_changed,
)

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant

from custom_components.swizzle.const import (
    DOMAIN,
    STORAGE_KEY,
    STORAGE_MINOR_VERSION,
    STORAGE_VERSION,
)
from custom_components.swizzle.storage import empty_data


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, title="Swizzle", data={})
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def test_first_run_writes_empty_store(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    saved = hass_storage[STORAGE_KEY]
    assert saved["version"] == STORAGE_VERSION
    assert saved["minor_version"] == STORAGE_MINOR_VERSION
    assert saved["data"] == empty_data()
    assert not any(saved["data"].values())


async def test_data_survives_a_reload(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    """Also a change still waiting for its delayed save."""
    entry = await _setup(hass)
    store = entry.runtime_data.store
    store.data["items"]["i1"] = {"id": "i1", "label": "Rye"}
    store.async_schedule_save()

    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.runtime_data.store is not store
    assert entry.runtime_data.store.data["items"] == {"i1": {"id": "i1", "label": "Rye"}}


async def test_changes_are_saved(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer
) -> None:
    entry = await _setup(hass)
    store = entry.runtime_data.store
    store.data["items"]["i1"] = {"id": "i1", "label": "Rye"}
    store.async_schedule_save()
    freezer.tick(5)
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert hass_storage[STORAGE_KEY]["data"]["items"]["i1"]["label"] == "Rye"


async def test_migrates_an_older_store(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    hass_storage[STORAGE_KEY] = {
        "version": 1,
        "minor_version": 0,
        "key": STORAGE_KEY,
        "data": {"items": {"i1": {"id": "i1", "label": "Rye"}}},
    }
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    expected = {**empty_data(), "items": {"i1": {"id": "i1", "label": "Rye"}}}
    assert entry.runtime_data.store.data == expected
    # The migrated shape is written back at the new version.
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION
    assert hass_storage[STORAGE_KEY]["data"] == expected


async def test_newer_store_refuses_to_load(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """A downgrade must not load (and must not overwrite) a newer file."""
    newer = {
        "version": STORAGE_VERSION + 1,
        "minor_version": 1,
        "key": STORAGE_KEY,
        "data": {"future": True},
    }
    hass_storage[STORAGE_KEY] = dict(newer)
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert hass_storage[STORAGE_KEY] == newer
