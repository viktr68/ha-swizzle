"""The device each bar has, with its switch and two sensors (SPEC §8d)."""

from __future__ import annotations

from datetime import timedelta
from typing import Any
from unittest.mock import patch

import pytest
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from homeassistant.auth.const import GROUP_ID_USER
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.util import dt as dt_util

from custom_components.swizzle import access, bars, binary_sensor, evenings, guest, phones, sensor, switch
from custom_components.swizzle.const import DOMAIN

from .pages import OnePage

EVENING, PAGE, ORDERS = "switch.swizzle_bar_evening", "binary_sensor.swizzle_bar_guest_page", "sensor.swizzle_bar_orders_waiting"
ALL = (EVENING, PAGE, ORDERS)


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


@pytest.fixture
def home(store) -> str:
    return next(iter(store.data["bars"]))


def _device(hass: HomeAssistant, bar_id: str) -> dr.DeviceEntry | None:
    (entry,) = hass.config_entries.async_entries(DOMAIN)
    return dr.async_get(hass).async_get_device_by_identifier((DOMAIN, bar_id), entry.entry_id)


async def _changed(hass: HomeAssistant, store: Any) -> None:
    store.async_changed()
    await hass.async_block_till_done()


async def _turn(hass: HomeAssistant, how: str, context: Context | None = None, entity_id: str = EVENING) -> None:
    await hass.services.async_call("switch", f"turn_{how}", {"entity_id": entity_id}, blocking=True, context=context)
    await hass.async_block_till_done()


async def test_what_they_say_and_nothing_more(hass, store, home) -> None:
    assert [hass.states.get(one).state for one in ALL] == ["off", "off", "0"]
    page = OnePage(hass)
    await page.start({"orders": True})
    store.orders.add(home, "v" * 22, "water", "ingredient_id", "Zebedee")
    store.async_orders_changed()
    await hass.async_block_till_done()
    assert [hass.states.get(one).state for one in ALL] == ["off", "on", "1"]
    assert dict(hass.states.get(PAGE).attributes) == {"friendly_name": "Bar Guest page"}
    assert dict(hass.states.get(ORDERS).attributes) == {
        "friendly_name": "Bar Orders waiting", "unit_of_measurement": "orders", "state_class": "measurement"
    }
    record = page.running()
    told = repr([one.as_dict() for one in hass.states.async_all()])
    assert "Zebedee" not in told
    assert record["code"] not in told
    await page.end()
    await hass.async_block_till_done()
    assert [hass.states.get(one).state for one in ALL] == ["off", "off", "0"]


async def test_the_page_goes_off_when_its_time_is_up(hass, store, home) -> None:
    await OnePage(hass).start({}, hours=min(guest.HOURS))
    await hass.async_block_till_done()
    assert hass.states.get(PAGE).state == "on"
    later = dt_util.utcnow() + timedelta(days=2)
    with patch("homeassistant.util.dt.utcnow", return_value=later):
        async_fire_time_changed(hass, later)
        await hass.async_block_till_done()
        assert hass.states.get(PAGE).state == "off"


async def test_the_switch_starts_and_ends_an_evening(hass, store, home) -> None:
    await _turn(hass, "on")
    assert hass.states.get(EVENING).state == "on"
    (evening,) = store.data["evenings"].values()
    assert (evening["bar_id"], evening["name"], evening["menu_id"], evening["ended_at"]) == (home, None, None, None)
    assert OnePage(hass).running() is None
    # On already: nothing changes.
    before = dict(evening)
    await _turn(hass, "on")
    assert list(store.data["evenings"].values()) == [before]
    await _turn(hass, "off")
    assert hass.states.get(EVENING).state == "off"
    assert store.data["evenings"][evening["id"]]["ended_at"] is not None
    await _turn(hass, "off")
    assert len(store.data["evenings"]) == 1


async def test_it_follows_the_panel(hass, store, home) -> None:
    evening = evenings.save(store.data, {"bar_id": home, "name": "Friends"}, None, "u1", dt_util.utcnow())
    await _changed(hass, store)
    assert hass.states.get(EVENING).state == "on"
    assert "Friends" not in repr(hass.states.get(EVENING))
    evenings.end(store.data, evening["id"], dt_util.utcnow())
    await _changed(hass, store)
    assert hass.states.get(EVENING).state == "off"


async def test_who_only_looks_cannot_turn_it(hass, store, home, hass_admin_user) -> None:
    # May use entities in Home Assistant, and is read-only in Swizzle.
    user = await hass.auth.async_create_user("Looker", group_ids=[GROUP_ID_USER])
    store.data["settings"][access.SETTING] = [user.id]
    for how in ("on", "off"):
        with pytest.raises(ServiceValidationError) as refused:
            await _turn(hass, how, Context(user_id=user.id))
        assert refused.value.translation_key == "read_only"
    assert store.data["evenings"] == {}
    await _turn(hass, "on", Context(user_id=hass_admin_user.id))
    (evening,) = store.data["evenings"].values()
    assert evening["created_by"] == hass_admin_user.id
    with pytest.raises(ServiceValidationError):
        await _turn(hass, "off", Context(user_id=user.id))
    assert hass.states.get(EVENING).state == "on"


async def test_a_bar_that_is_new_renamed_put_away_or_deleted(hass, store, home) -> None:
    registry = er.async_get(hass)
    patio = bars.save_bar(store.data, {"name": "Patio"}, None, None)["id"]
    await _changed(hass, store)
    assert _device(hass, patio).name == "Patio"
    patio_switch = "switch.swizzle_patio_evening"
    assert hass.states.get(patio_switch).state == "off"
    await _turn(hass, "on", entity_id=patio_switch)
    assert [hass.states.get(one).state for one in (patio_switch, EVENING)] == ["on", "off"]
    await _turn(hass, "off", entity_id=patio_switch)

    bars.save_bar(store.data, {"name": "Terrace"}, patio, None)
    await _changed(hass, store)
    device = _device(hass, patio)
    assert device.name == "Terrace"
    assert hass.states.get(patio_switch).state == "off"
    assert len(er.async_entries_for_device(registry, device.id)) == 3

    bars.put_away(store.data, patio, True)
    await _changed(hass, store)
    assert hass.states.get(patio_switch).state == "unavailable"
    assert hass.states.get(EVENING).state == "off"
    bars.put_away(store.data, patio, False)
    await _changed(hass, store)
    assert hass.states.get(patio_switch).state == "off"

    bars.delete_bar(store.data, patio)
    await _changed(hass, store)
    assert _device(hass, patio) is None
    assert hass.states.get(patio_switch) is None
    assert registry.async_get(patio_switch) is None
    assert _device(hass, home) is not None


async def test_after_a_restart(hass, loaded_entry, store, home) -> None:
    """A bar that was deleted while the integration was off takes its device with it; the rest is as it was."""
    ids = {one.unique_id for one in er.async_entries_for_config_entry(er.async_get(hass), loaded_entry.entry_id)}
    dr.async_get(hass).async_get_or_create(config_entry_id=loaded_entry.entry_id, identifiers={(DOMAIN, "gone")}, name="Gone")
    dr.async_get(hass).async_update_device(_device(hass, home).id, name_by_user="Mine")
    assert await hass.config_entries.async_reload(loaded_entry.entry_id)
    await hass.async_block_till_done()
    assert _device(hass, "gone") is None
    assert _device(hass, home).name_by_user == "Mine"
    assert {one.unique_id for one in er.async_entries_for_config_entry(er.async_get(hass), loaded_entry.entry_id)} == ids
    assert _device(hass, loaded_entry.entry_id) is not None


def test_whatever_changes_something_carries_an_access_mark() -> None:
    """The switch of a bar, a button in a notification, and any other entity that comes to do something."""
    changing = [
        (kind.__name__, name, method)
        for module in (binary_sensor, sensor, switch)
        for kind in vars(module).values()
        if isinstance(kind, type) and kind.__module__ == module.__name__
        for name, method in vars(kind).items()
        if name.startswith(("async_turn_", "async_press", "async_set_", "async_toggle"))
    ]
    assert len(changing) == 2
    changing.append(("OrderNotices", "_settle", phones.OrderNotices._settle))  # noqa: SLF001
    assert [(kind, name) for kind, name, method in changing if access.access_of(method) != access.SHARED] == []
