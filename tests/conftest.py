"""Shared fixtures."""

from __future__ import annotations

from collections.abc import Iterator

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant.core import HomeAssistant

from custom_components.swizzle import catalog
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


# The built-in recipes the matching was checked against by hand. With more of them, what can be made and
# what to buy next would be other answers, so the tests that name every one keep to these.
CHECKED = """
americano daiquiri dry_martini manhattan negroni boulevardier old_fashioned sazerac whiskey_sour sidecar
margarita cosmopolitan clover_club last_word pisco_sour penicillin bramble caipirinha mai_tai
queens_park_swizzle pina_colada gin_and_tonic tom_collins gin_fizz mojito moscow_mule dark_n_stormy
cuba_libre paloma bloody_mary mint_julep aperol_spritz french_75 bellini espresso_martini white_russian
irish_coffee shirley_temple virgin_mojito virgin_mary
""".split()
CHECKED_VERSIONS = [*(f"{one}.classic" for one in CHECKED), "dry_martini.fifty_fifty", "manhattan.perfect", "sazerac.rye"]


@pytest.fixture(scope="module")
def checked_recipes() -> Iterator[None]:
    """Only the recipes above, however many there are."""
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(catalog, "DRINKS", {one: catalog.DRINKS[one] for one in CHECKED})
        patch.setattr(catalog, "VERSIONS", {one: catalog.VERSIONS[one] for one in CHECKED_VERSIONS})
        yield
