"""The sensors (SPEC §8)."""

from __future__ import annotations

import pytest

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from custom_components.swizzle import bars, batches, recipes

pytestmark = pytest.mark.usefixtures("checked_recipes")


@pytest.fixture
def store(loaded_entry):
    return loaded_entry.runtime_data.store


KEYS = ("ready", "one_short", "low", "out", "past_best", "too_warm")


def _state(hass: HomeAssistant, key: str):
    return hass.states.get(f"sensor.swizzle_{key}")


async def test_an_empty_bar(hass: HomeAssistant, store) -> None:
    states = {key: _state(hass, key).state for key in KEYS}
    assert states == dict.fromkeys(KEYS, "0")


async def test_they_follow_the_bars(hass: HomeAssistant, store) -> None:
    data = store.data
    home = next(iter(data["bars"]))
    cart, away = (bars.save_bar(data, {"name": name}, None, None)["id"] for name in ("Cart", "Away"))
    for bar_id, one, more in (
        (home, "gin", {"status": "low", "label": "Tanqueray"}),
        (home, "tonic_water", {}),
        (home, "sweet_vermouth", {}),
        (cart, "vodka", {}),
        (cart, "ginger_beer", {}),
        (None, "lime", {}),
        (None, "egg", {"status": "out"}),
        (away, "cola", {"status": "out"}),
        (away, "rum", {"status": "low"}),
    ):
        bars.add_item(data, {"bar_id": bar_id, "ingredient_id": one, **more}, None)
    bars.put_away(data, away, True)
    store.async_changed()
    await hass.async_block_till_done()

    ready = _state(hass, "ready")
    assert (ready.state, ready.attributes["unit_of_measurement"]) == ("2", "drinks")
    assert ready.attributes["bars"] == [
        {"bar": "Bar", "bar_id": home, "drinks": ["Gin and Tonic"], "drink_ids": ["gin_and_tonic"], "with_a_swap": []},
        {"bar": "Cart", "bar_id": cart, "drinks": ["Moscow Mule"], "drink_ids": ["moscow_mule"], "with_a_swap": []},
    ]
    one_short = _state(hass, "one_short")
    assert {"buy": "Campari", "ingredient_id": "campari", "drinks": ["Negroni"]} in one_short.attributes["buy_next"]
    assert int(one_short.state) >= 1
    ids = {one["ingredient_id"]: one["id"] for one in data["items"].values()}
    assert _state(hass, "low").attributes["items"] == [{"name": "Tanqueray", "bar": "Bar", "item_id": ids["gin"]}]
    out = _state(hass, "out")
    assert (out.state, out.attributes["items"]) == ("1", [{"name": "Eggs", "bar": None, "item_id": ids["egg"]}])

    recipes.hide_drink(data, "moscow_mule", True)
    store.async_changed()
    await hass.async_block_till_done()
    assert _state(hass, "ready").state == "1"


async def test_the_ids_are_the_same_in_every_language(hass: HomeAssistant, hass_storage) -> None:
    from pytest_homeassistant_custom_component.common import MockConfigEntry

    hass.config.language = "sv"
    entry = MockConfigEntry(domain="swizzle", title="Swizzle", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    ids = {e.entity_id for e in er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)}
    of_the_bar = {"binary_sensor.swizzle_bar_guest_page", "sensor.swizzle_bar_orders_waiting", "switch.swizzle_bar_evening"}
    assert ids == {f"sensor.swizzle_{key}" for key in KEYS} | of_the_bar
    assert _state(hass, "ready").name == "Swizzle Drinkar som går att göra"


async def test_they_go_when_it_is_unloaded(hass: HomeAssistant, loaded_entry) -> None:
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    await hass.async_block_till_done()
    assert _state(hass, "ready").state == "unavailable"


async def test_ready_with_a_swap_says_which(hass: HomeAssistant, store) -> None:
    home = next(iter(store.data["bars"]))
    for one in ("gin", "aperol", "sweet_vermouth"):
        bars.add_item(store.data, {"bar_id": home, "ingredient_id": one}, None)
    bars.set_swaps(store.data, "campari", ["aperol"])
    store.async_changed()
    await hass.async_block_till_done()
    at = _state(hass, "ready").attributes["bars"][0]
    assert "Negroni" in at["drinks"]
    assert {"drink": "Negroni", "swaps": [{"for": "Campari", "use": "Aperol"}]} in at["with_a_swap"]


async def test_a_bottle_counts_as_ready_and_not_as_one_short(hass: HomeAssistant, store) -> None:
    """Mixed ahead (SPEC §7d): the gin is all in it."""
    data = store.data
    home = next(iter(data["bars"]))
    for one in ("campari", "sweet_vermouth"):
        bars.add_item(data, {"bar_id": home, "ingredient_id": one}, None)
    store.async_changed()
    await hass.async_block_till_done()
    short = int(_state(hass, "one_short").state)
    assert _state(hass, "ready").state == "0"
    batches.make(data, "negroni.classic", home, 5, "ice", 0.05, [], None, dt_util.utcnow())
    store.async_changed()
    await hass.async_block_till_done()
    ready = _state(hass, "ready")
    assert (ready.state, ready.attributes["bars"]) == (
        "1", [{"bar": "Bar", "bar_id": home, "drinks": ["Negroni"], "drink_ids": ["negroni"], "with_a_swap": []}]
    )
    assert int(_state(hass, "one_short").state) == short - 1
