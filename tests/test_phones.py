"""The notification for each order, on the phones that were picked (SPEC §8d)."""

from __future__ import annotations

import json
import logging
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_capture_events, async_mock_service

from homeassistant.auth.const import GROUP_ID_USER
from homeassistant.const import EVENT_HOMEASSISTANT_STOP, MATCH_ALL
from homeassistant.core import Context, HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.swizzle import access, bars, batches, menus, settling
from custom_components.swizzle.const import DOMAIN

from .pages import OnePage
from .test_orders import NAME, NEGRONI, Phone

TAPPED = "mobile_app_notification_action"


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


@pytest.fixture
def home(store) -> str:
    return next(iter(store.data["bars"]))


async def _phone(hass: HomeAssistant, name: str, **more: Any) -> tuple[MockConfigEntry, Any]:
    user = await hass.auth.async_create_user(f"Owner of {name}", group_ids=[GROUP_ID_USER])
    data = {"device_name": name, "user_id": user.id, "os_name": "iOS", "os_version": "26.1", **more}
    entry = MockConfigEntry(domain="mobile_app", title=name, data=data)
    entry.add_to_hass(hass)
    return entry, user


@pytest.fixture
async def iphone(hass, store, hass_owner_user) -> Any:
    return await _phone(hass, "Blue Phone")


@pytest.fixture
async def android(hass, store, hass_owner_user) -> Any:
    return await _phone(hass, "Green Phone", os_name="Android", os_version="34")


@pytest.fixture
def blue(hass, iphone) -> list[Any]:
    return async_mock_service(hass, "notify", "mobile_app_blue_phone")


@pytest.fixture
def green(hass, android) -> list[Any]:
    return async_mock_service(hass, "notify", "mobile_app_green_phone")


@pytest.fixture
async def order(hass, store, home, iphone, android, blue, green, hass_client_no_auth) -> Any:
    """What a guest does on the page, with both phones picked."""
    add = lambda one, **more: bars.add_item(store.data, {"bar_id": home, "ingredient_id": one, **more}, None)["id"]  # noqa: E731
    for one in ("gin", "sweet_vermouth", "campari"):
        add(one)
    beer = add("ipa", label="Hop Garden", serve=True, count=6)
    entries = [{"version_id": NEGRONI}, {"item_id": beer}, {"ingredient_id": "water"}]
    menu = menus.save(store.data, {"name": "Tonight", "entries": entries}, None, None)["id"]
    store.data["settings"]["order_phones"] = [iphone[0].entry_id, android[0].entry_id]
    store.async_changed()
    page = OnePage(hass)
    await page.start({"orders": True, "menu_id": menu})
    guest = Phone(await hass_client_no_auth(), page)

    async def send(entry_id: str = NEGRONI) -> str:
        order_id = await guest.order(beer if entry_id == "beer" else entry_id, NAME)
        await hass.async_block_till_done()
        return order_id

    send.guest = guest
    return send


async def _tap(hass: HomeAssistant, call: Any, button: int, user_id: str | None) -> None:
    action = call.data["data"]["actions"][button]["action"]
    hass.bus.async_fire(TAPPED, {"action": action}, context=Context(user_id=user_id))
    await hass.async_block_till_done()


def _cleared(calls: list[Any]) -> list[str]:
    return [one.data["data"]["tag"] for one in calls if one.data["message"] == "clear_notification"]


async def test_off_until_phones_are_picked(hass, store, order, blue, green, iphone) -> None:
    store.data["settings"].pop("order_phones")
    await order()
    assert not blue and not green
    # One that waited already isn't sent when one is picked later.
    store.data["settings"]["order_phones"] = [iphone[0].entry_id]
    second = await order("water")
    assert [one.data["data"]["tag"] for one in blue] == [f"swizzle_order_{second}"]


async def test_what_it_says(hass, store, home, order, blue, green, iphone) -> None:
    order_id = await order()
    (said,), (other,) = blue, green
    assert (said.data["title"], said.data["message"]) == ("Negroni", "A guest would like this")
    data = said.data["data"]
    path = f"/swizzle/tonight/at/{home}"
    assert data["tag"] == other.data["data"]["tag"] == f"swizzle_order_{order_id}"
    # Each kind of phone gets only what its app opens.
    assert (data["url"], "clickAction" in data) == ({"_": path}, False)
    assert (other.data["data"]["clickAction"], "url" in other.data["data"]) == (path, False)
    assert [one["title"] for one in data["actions"]] == ["Made it", "Not this one"]
    assert all(one["authenticationRequired"] is True for one in data["actions"])
    assert data["actions"] != other.data["data"]["actions"]
    await order("beer")
    await order("water")
    assert [(one.data["title"], one.data["data"]["actions"][0]["title"]) for one in blue[1:]] == [("Hop Garden", "Served it"), ("Water", "Done")]
    # With another bar in use it says which.
    bars.save_bar(store.data, {"name": "Patio"}, None, None)
    await _none_waiting(hass, store)
    await order()
    assert blue[-1].data["message"] == "A guest would like this at Bar"


async def _none_waiting(hass: HomeAssistant, store: Any) -> None:
    """Out of the way: one phone may have three waiting."""
    for one in store.orders.waiting():
        settling.declined(store, one.id)
    await hass.async_block_till_done()


async def test_in_the_households_language(hass, order, blue) -> None:
    hass.config.language = "sv"
    await order()
    assert blue[0].data["message"] == "En gäst vill ha den här"
    assert [one["title"] for one in blue[0].data["data"]["actions"]] == ["Gjord", "Inte den här"]


async def test_the_guests_name_is_nowhere(hass, store, order, blue, green, android, caplog) -> None:
    caplog.set_level(logging.DEBUG)
    events = async_capture_events(hass, MATCH_ALL)
    await order()
    await _tap(hass, blue[0], 0, android[1].id)
    sent = [dict(one.data) for one in (*blue, *green)]
    assert len(sent) == 4
    for what in (sent, [one.as_dict() for one in events], caplog.text, store.data):
        assert NAME not in json.dumps(what, default=str)
    code = OnePage(hass).running()["code"]
    assert code not in json.dumps(sent, default=str)


async def test_made(hass, store, home, order, blue, green, iphone) -> None:
    order_id = await order()
    await _tap(hass, blue[0], 0, iphone[1].id)
    (pour,) = store.data["pours"].values()
    assert (pour["version_id"], pour["bar_id"], pour["made_by"]) == (NEGRONI, home, iphone[1].id)
    assert await order.guest.states() == ["ready"]
    # Gone on both phones, once.
    assert _cleared(blue) == _cleared(green) == [f"swizzle_order_{order_id}"]
    # A second tap changes nothing and says so, there and nowhere else.
    await _tap(hass, green[0], 0, iphone[1].id)
    assert len(store.data["pours"]) == 1
    assert "isn't waiting any more" in green[-1].data["message"]
    assert green[-1].data["data"]["tag"] == "swizzle_answer"
    assert len(blue) == 2


async def test_not_this_one(hass, store, order, blue, green, iphone) -> None:
    await order()
    await _tap(hass, blue[0], 1, iphone[1].id)
    assert store.data["pours"] == {}
    assert await order.guest.states() == ["declined"]
    assert len(_cleared(green)) == 1


async def test_served_as_on_tonight(hass, store, home, order, blue, iphone) -> None:
    """From the bottle it was mixed in, and a beer by the bottle. Water isn't logged."""
    batch = batches.make(store.data, NEGRONI, home, 5, "ice", 0.05, [], None, dt_util.utcnow())
    store.async_changed()
    for one in (NEGRONI, "beer", "water"):
        await order(one)
    for call in list(blue):
        await _tap(hass, call, 0, iphone[1].id)
    mixed, beer = store.data["pours"].values()
    assert mixed["batch_id"] == batch["id"]
    assert store.data["batches"][batch["id"]]["left"] == 4
    assert beer["serving"] == "bottle"
    assert not store.orders.waiting()


@pytest.mark.parametrize("who", ["nobody", "unknown", "inactive"])
async def test_a_tap_without_a_user_changes_nothing(hass, store, order, blue, iphone, who) -> None:
    await order()
    if who == "inactive":
        await hass.auth.async_deactivate_user(iphone[1])
    user_id = {"nobody": None, "unknown": "nope", "inactive": iphone[1].id}[who]
    for button in (0, 1):
        await _tap(hass, blue[0], button, user_id)
        assert "Use Tonight" in blue[-1].data["message"]
    assert store.data["pours"] == {} and len(store.orders.waiting()) == 1


async def test_who_only_looks(hass, store, order, blue, green, iphone, android) -> None:
    """Isn't sent what is asked for, and can't act on what was sent before."""
    await order()
    store.data["settings"][access.SETTING] = [iphone[1].id]
    for button in (0, 1):
        await _tap(hass, blue[0], button, iphone[1].id)
        assert "read-only" in blue[-1].data["message"]
    assert store.data["pours"] == {} and len(store.orders.waiting()) == 1
    before = len(blue)
    await order("water")
    assert (len(blue), len(green)) == (before, 2)


async def test_an_android_that_does_not_ask_to_be_unlocked_gets_no_buttons(hass, store, order, blue, green, android) -> None:
    for version, has in (("30", False), ("31", True), ("12 beta", False), (None, False)):
        hass.config_entries.async_update_entry(android[0], data={**android[0].data, "os_version": version})
        await order("water")
        assert ("actions" in green[-1].data["data"]) is has, version
        await _none_waiting(hass, store)


async def test_cleared_when_it_is_taken_back_or_the_page_ends(hass, store, order, blue, green) -> None:
    first = await order()
    await order.guest.send(take_back=first)
    await hass.async_block_till_done()
    assert _cleared(blue) == _cleared(green) == [f"swizzle_order_{first}"]
    second = await order()
    await OnePage(hass).end()
    await hass.async_block_till_done()
    assert _cleared(blue)[1:] == [f"swizzle_order_{second}"]


async def test_cleared_when_home_assistant_stops_or_swizzle_is_unloaded(hass, loaded_entry, store, order, blue) -> None:
    first = await order()
    hass.bus.async_fire(EVENT_HOMEASSISTANT_STOP)
    await hass.async_block_till_done()
    assert _cleared(blue) == [f"swizzle_order_{first}"]
    second = await order("water")
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    await hass.async_block_till_done()
    assert _cleared(blue)[-1] == f"swizzle_order_{second}"
    before = len(blue)
    await _tap(hass, blue[0], 0, None)
    assert len(blue) == before


async def test_a_phone_that_fails_does_not_keep_it_from_the_others(hass, store, order, green, caplog) -> None:
    async def fails(call: Any) -> None:
        raise RuntimeError(f"no {call.data['title']} for Blue Phone")

    hass.services.async_register("notify", "mobile_app_blue_phone", fails)
    await order()
    assert len(green) == 1
    ours = [one.getMessage() for one in caplog.records if one.name.startswith("custom_components.swizzle")]
    assert ours == ["A phone could not be told about an order (RuntimeError)"]


async def test_other_buttons_and_nonsense(hass, store, order, blue) -> None:
    await order()
    for action in ("OPEN", None, 7, "SWIZZLE_MADE", "SWIZZLE_MADE_", "SWIZZLE_NOT_x_y", "SWIZZLE_MADE__"):
        hass.bus.async_fire(TAPPED, {"action": action})
    hass.bus.async_fire(TAPPED, {})
    await hass.async_block_till_done()
    assert len(blue) == 1 and len(store.orders.waiting()) == 1


async def test_the_phones_to_pick_from(hass, store, iphone, android, blue, green, hass_ws_client) -> None:
    looker = await _phone(hass, "Amber Phone")
    async_mock_service(hass, "notify", "mobile_app_amber_phone")
    twin, _ = await _phone(hass, "Green phone")
    store.data["settings"][access.SETTING] = [looker[1].id]
    client = await hass_ws_client()

    async def send(command: str, **values: Any) -> Any:
        await client.send_json_auto_id({"type": f"{DOMAIN}/{command}", **values})
        reply = await client.receive_json()
        return reply["result"] if reply["success"] else reply["error"]["code"]

    assert await send("phones") == [
        {"id": iphone[0].entry_id, "name": "Blue Phone", "reachable": True},
        {"id": android[0].entry_id, "name": "Green Phone", "reachable": False},
        {"id": twin.entry_id, "name": "Green phone", "reachable": False},
    ]
    assert await send("settings/save", order_phones=[iphone[0].entry_id]) is None
    assert (await send("data"))["settings"]["order_phones"] == [iphone[0].entry_id]


async def test_who_only_looks_does_not_get_the_list(hass, store, iphone, hass_ws_client) -> None:
    token = await hass.auth.async_create_refresh_token(iphone[1], "https://example.com/")
    store.data["settings"][access.SETTING] = [iphone[1].id]
    client = await hass_ws_client(hass, hass.auth.async_create_access_token(token))
    for command in ({"type": "swizzle/phones"}, {"type": "swizzle/settings/save", "order_phones": []}):
        await client.send_json_auto_id(command)
        assert (await client.receive_json())["error"]["translation_key"] == "read_only"


async def test_the_phones_are_not_in_a_backup(hass, store, order, hass_client) -> None:
    client = await hass_client()
    text = await (await client.get(f"/api/{DOMAIN}/export/backup?photos=0")).text()
    assert "order_phones" not in text
