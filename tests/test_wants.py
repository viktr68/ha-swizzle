"""The Want to make list (SPEC §7c): its rules, its commands and its event."""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import async_capture_events, async_fire_time_changed

from homeassistant.core import HomeAssistant

from custom_components.swizzle import bars, recipes, wants
from custom_components.swizzle.const import EVENT_WANT_READY
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data
from custom_components.swizzle.want_ready import SETTLE

DAY = date(2026, 12, 30)


@pytest.fixture
def data() -> dict[str, Any]:
    data = empty_data()
    bars.ensure_start(data, "en")
    return data


def _refused(key: str):
    return pytest.raises(SwizzleError, check=lambda err: err.key == key)


def test_a_drink_or_a_few_words(data) -> None:
    drink = wants.add(data, {"drink_id": "negroni", "note": "for Friday"}, "u1")
    beer = wants.add(data, {"text": "That IPA from the fair"}, "u1")
    assert list(data["wants"]) == [drink["id"], beer["id"]]
    assert (drink["drink_id"], drink["text"], drink["note"], drink["done_on"]) == ("negroni", None, "for Friday", None)
    assert (beer["drink_id"], beer["created_by"]) == (None, "u1")


def test_not_nothing_not_both_and_not_what_is_not_there(data) -> None:
    for values in ({}, {"text": None}, {"drink_id": "negroni", "text": "Negroni"}):
        with _refused("want_missing"):
            wants.add(data, values, None)
    with _refused("not_found"):
        wants.add(data, {"drink_id": "nope"}, None)
    assert data["wants"] == {}


def test_a_drink_is_on_the_list_once_and_can_be_wanted_again(data) -> None:
    want = wants.add(data, {"drink_id": "negroni", "note": "x"}, None)
    assert wants.tick(data, want["id"], True, DAY)["done_on"] == "2026-12-30"
    again = wants.add(data, {"drink_id": "negroni"}, None)
    assert (again["id"], again["done_on"], again["note"], len(data["wants"])) == (want["id"], None, "x", 1)


def test_changing_and_deleting(data) -> None:
    beer = wants.add(data, {"text": "IPA"}, None)
    drink = wants.add(data, {"drink_id": "negroni"}, None)
    assert wants.save(data, beer["id"], {"text": "Better IPA", "note": "y"})["text"] == "Better IPA"
    for want, text in ((beer, None), (drink, "Words")):
        with _refused("want_missing"):
            wants.save(data, want["id"], {"text": text})
    wants.delete(data, beer["id"])
    with _refused("not_found"):
        wants.delete(data, beer["id"])
    assert list(data["wants"]) == [drink["id"]]


def test_a_deleted_drink_leaves_the_list(data) -> None:
    line = {"ingredient_id": "gin", "amount": 30}
    drink = recipes.add_drink(data, {"name": "Mine"}, {"name": "One", "glass": "rocks", "lines": [line]}, None)
    wants.add(data, {"drink_id": drink["id"]}, None)
    recipes.delete_drink(data, drink["id"])
    assert data["wants"] == {}


async def test_the_commands(hass: HomeAssistant, hass_ws_client, hass_admin_user, loaded_entry) -> None:
    client = await hass_ws_client(hass)

    async def send(command: str, **fields: Any) -> dict[str, Any]:
        await client.send_json_auto_id({"type": f"swizzle/{command}", **fields})
        return await client.receive_json()

    want = (await send("want/add", drink_id="negroni", note="  soon "))["result"]
    assert want["note"] == "soon"
    assert (await send("want/tick", want_id=want["id"], done=True))["result"]["done_on"]
    assert (await send("want/save", want_id=want["id"], note=""))["result"]["note"] is None
    data = (await send("data"))["result"]
    assert [one["id"] for one in data["wants"]] == [want["id"]]
    assert data["people"] == {hass_admin_user.id: hass_admin_user.name}
    assert (await send("want/add"))["error"]["translation_key"] == "want_missing"
    assert (await send("want/delete", want_id=want["id"]))["success"]
    assert (await send("data"))["result"]["wants"] == []


# --- The event ---


@pytest.fixture
def home(hass: HomeAssistant, loaded_entry, freezer):
    """The loaded store, with a way to change it and wait."""
    store = loaded_entry.runtime_data.store
    bar_id = next(iter(store.data["bars"]))

    class Home:
        data = store.data
        bar = bar_id

        @staticmethod
        def add(*what: str, bar: str | None = bar_id) -> dict[str, Any]:
            for one in what:
                item = bars.add_item(store.data, {"bar_id": bar, "ingredient_id": one}, None)
            store.async_changed()
            return item

        @staticmethod
        def status(item: dict[str, Any], status: str) -> None:
            bars.set_status(store.data, item["id"], status, DAY)
            store.async_changed()

        @staticmethod
        def want(drink_id: str) -> dict[str, Any]:
            want = wants.add(store.data, {"drink_id": drink_id}, None)
            store.async_changed()
            return want

        @staticmethod
        async def wait(seconds: float = SETTLE + 1) -> None:
            freezer.tick(timedelta(seconds=seconds))
            async_fire_time_changed(hass)
            await hass.async_block_till_done()

    return Home


async def test_event_when_a_wanted_drink_becomes_ready(hass: HomeAssistant, home) -> None:
    events = async_capture_events(hass, EVENT_WANT_READY)
    home.want("negroni")
    home.add("gin", "campari")
    await home.wait()
    assert events == []
    home.add("sweet_vermouth")
    await home.wait()
    bar = {"bar_id": home.bar, "bar": "Bar"}
    assert [e.data for e in events] == [{"drink_id": "negroni", "drink": "Negroni", "bars": [bar]}]
    # Still ready after another change: nothing new.
    home.add("cola")
    await home.wait()
    assert len(events) == 1


async def test_no_event_for_a_slip_that_is_undone(hass: HomeAssistant, home) -> None:
    events = async_capture_events(hass, EVENT_WANT_READY)
    home.want("negroni")
    item = home.add("gin", "campari", "sweet_vermouth")
    await home.wait()
    home.status(item, "out")
    await home.wait(5)
    home.status(item, "have")
    await home.wait()
    assert len(events) == 1
    # Out for real and bought again is news.
    home.status(item, "out")
    await home.wait()
    home.status(item, "have")
    await home.wait()
    assert len(events) == 2


async def test_no_event_for_what_was_ready_already_is_ticked_or_has_to_be_fetched(hass: HomeAssistant, home) -> None:
    events = async_capture_events(hass, EVENT_WANT_READY)
    home.add("gin", "tonic_water")
    await home.wait()
    home.want("gin_and_tonic")  # could be made before it was wanted
    done = home.want("americano")
    wants.tick(home.data, done["id"], True, DAY)
    home.want("boulevardier")
    cart = bars.save_bar(home.data, {"name": "Cart"}, None, None)["id"]
    home.add("campari", "sweet_vermouth", "soda_water")
    home.add("bourbon", bar=cart)
    await home.wait()
    assert events == []


async def test_event_names_every_bar_once(hass: HomeAssistant, home) -> None:
    events = async_capture_events(hass, EVENT_WANT_READY)
    bars.save_bar(home.data, {"name": "Cart"}, None, None)
    home.want("gin_and_tonic")
    home.add("gin", "tonic_water", bar=None)
    await home.wait()
    assert [[one["bar"] for one in e.data["bars"]] for e in events] == [["Bar", "Cart"]]


async def test_nothing_waits_after_unloading(hass: HomeAssistant, home, loaded_entry) -> None:
    events = async_capture_events(hass, EVENT_WANT_READY)
    home.want("gin_and_tonic")
    home.add("gin", "tonic_water")
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    await home.wait()
    assert events == []
