"""Shared fixtures."""

from __future__ import annotations

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant.core import HomeAssistant

from custom_components.swizzle.const import DOMAIN


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations):
    """Let HA load custom_components/swizzle in every test."""
    return


@pytest.fixture
async def loaded_entry(hass: HomeAssistant) -> MockConfigEntry:
    """A Swizzle entry set up from an empty store."""
    entry = MockConfigEntry(domain=DOMAIN, title="Swizzle", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry
