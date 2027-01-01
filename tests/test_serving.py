"""How cold things are and should be (SPEC §6c): the sums, the sensors on the places, and who is told."""

from __future__ import annotations

from copy import deepcopy
from datetime import UTC, datetime, timedelta
import json
from pathlib import Path
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_system import METRIC_SYSTEM, US_CUSTOMARY_SYSTEM

from custom_components.swizzle import bars, bottling, catalog, filed, incoming, outgoing, serving, thermometers
from custom_components.swizzle.const import SIGNAL_CHANGED, STORAGE_MINOR_VERSION
from custom_components.swizzle.storage import empty_data, upgrade

from .pages import OnePage

EXPECTED = json.loads((Path(__file__).parent / "fixtures/serving.json").read_text(encoding="utf-8"))
FRIDGE, FREEZER = "sensor.some_fridge", "sensor.some_freezer"
SHOWN = {"device_class": "temperature", "unit_of_measurement": "°C"}


# --- The sums, which frontend/test/serving.test.ts holds the panel to as well ---------


def test_the_sums() -> None:
    assert [[within, at, serving.suits(within, at)] for within, at, _ in EXPECTED["suits"]] == EXPECTED["suits"]
    for abv, freezes in EXPECTED["freezes_at"]:
        assert serving.freezes_at(abv) == pytest.approx(freezes), abv
    for abv, at, what in EXPECTED["in_the_freezer"]:
        assert bottling.in_the_freezer(abv, at) == what, (abv, at)
    assert bottling.in_the_freezer(None, -18) is None
    assert bottling.in_the_freezer(30) == bottling.in_the_freezer(30, -18) == "icy"


async def test_as_it_is_written(hass: HomeAssistant) -> None:
    for celsius, unit, text in EXPECTED["shown"]:
        hass.config.units = METRIC_SYSTEM if unit == "°C" else US_CUSTOMARY_SYSTEM
        assert thermometers.shown(hass, celsius) == f"{text} {unit}"


def test_what_is_built_in_goes_down_the_tree() -> None:
    data = empty_data()
    said = {one: record["serve_c"] for one, record in catalog.INGREDIENTS.items() if record.get("serve_c")}
    assert {catalog.INGREDIENTS[one]["kind"] for one in said} >= {"beer_cider", "wine", "fortified_wine", "mixer"}
    for one in catalog.INGREDIENTS:
        near = next((said[up] for up in bars.line_up(data, one) if up in said), None)
        assert serving.best(data, one) == (tuple(near) if near else None), one
    assert serving.best(data, "gin") is None


def test_the_household_says_something_else() -> None:
    data = empty_data()
    usual = serving.best(data, "ipa")
    bars.set_serving(data, "ipa", [3.0, 5.0])
    assert serving.best(data, "ipa") == (3, 5)
    own = bars.save_ingredient(data, {"name": "Garage ale", "kind": "beer", "parent_id": "ipa"}, None, None)
    assert serving.best(data, own["id"]) == (3, 5)
    bars.set_serving(data, own["id"], [10.0, 12.0])
    assert serving.best(data, own["id"]) == (10, 12)
    for one in (own["id"], "ipa"):
        bars.set_serving(data, one, None)
    assert serving.best(data, own["id"]) == serving.best(data, "ipa") == usual
    assert "serve_c" not in data["ingredient_overrides"].get("ipa", {})


# --- The sensors ----------------------------------------------------------------------


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


@pytest.fixture
async def send(hass: HomeAssistant, hass_ws_client, loaded_entry):
    client = await hass_ws_client(hass)

    async def _send(command: str, **fields: Any) -> dict[str, Any]:
        await client.send_json_auto_id({"type": f"swizzle/{command}", **fields})
        return await client.receive_json()

    _send.client = client
    return _send


async def _pick(hass: HomeAssistant, store, **sensors: str | None) -> dict[str, str]:
    """Give places a sensor by the name of the place. Returns their ids."""
    places = [{**one, "sensor": sensors.get(one["name"], one["sensor"])} for one in store.data["settings"]["locations"]]
    bars.save_locations(store.data, places)
    store.async_changed()
    await hass.async_block_till_done()
    return {one["name"]: one["id"] for one in places}


async def _shows(hass: HomeAssistant, entity_id: str, state: Any, **attributes: Any) -> None:
    hass.states.async_set(entity_id, str(state), {**SHOWN, **attributes})
    await hass.async_block_till_done()


async def test_what_a_sensor_shows(hass: HomeAssistant) -> None:
    def read() -> float | None:
        return thermometers.read(hass, FRIDGE, dt_util.utcnow())

    assert read() is None
    for state, unit, celsius in (
        ("4.26", "°C", 4.3), ("39.2", "°F", 4.0), ("277.15", "K", 4.0), ("-0.01", "°C", 0.0),
        ("unavailable", "°C", None), ("unknown", "°C", None), ("cold", "°C", None), ("nan", "°C", None), ("inf", "°C", None),
        ("4", "%", None), ("4", None, None),
    ):  # fmt: skip
        await _shows(hass, FRIDGE, state, unit_of_measurement=unit)
        assert read() == celsius, (state, unit)


async def test_they_are_followed(hass: HomeAssistant, store) -> None:
    await _shows(hass, FRIDGE, 4)
    await _shows(hass, FREEZER, -19.5)
    assert store.temperatures == {}
    ids = await _pick(hass, store, Fridge=FRIDGE)
    assert store.temperatures == {ids["Fridge"]: 4}
    await _shows(hass, FRIDGE, 5)
    assert store.temperatures == {ids["Fridge"]: 5}
    await _pick(hass, store, Fridge=None, Freezer=FREEZER)
    assert store.temperatures == {ids["Freezer"]: -19.5}
    await _shows(hass, FREEZER, "unavailable")
    assert store.temperatures == {}
    await _shows(hass, FREEZER, -18)
    hass.states.async_remove(FREEZER)
    await hass.async_block_till_done()
    assert store.temperatures == {}


async def test_a_sensor_that_has_gone_silent_shows_nothing(hass: HomeAssistant, store, freezer) -> None:
    await _shows(hass, FRIDGE, 4)
    ids = await _pick(hass, store, Fridge=FRIDGE)
    freezer.tick(timedelta(hours=23))
    async_fire_time_changed(hass)
    # It says the same again: that is a report too, although nothing changes.
    await _shows(hass, FRIDGE, 4)
    freezer.tick(timedelta(hours=23, minutes=50))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert store.temperatures == {ids["Fridge"]: 4}
    freezer.tick(timedelta(minutes=20))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert store.temperatures == {}
    await _shows(hass, FRIDGE, 6)
    assert store.temperatures == {ids["Fridge"]: 6}


async def test_a_change_sends_no_data_and_writes_nothing(hass: HomeAssistant, hass_storage, store) -> None:
    await _shows(hass, FRIDGE, 4)
    await _pick(hass, store, Fridge=FRIDGE)
    changed: list[int] = []
    async_dispatcher_connect(hass, SIGNAL_CHANGED, lambda *_: changed.append(1))
    before = deepcopy(store.data)
    for one in (4.5, 5, 5.5):
        await _shows(hass, FRIDGE, one)
    assert store.temperatures and not changed and store.data == before
    assert "temperatures" not in json.dumps(hass_storage)


async def test_the_panel_is_told(hass: HomeAssistant, store, send) -> None:
    await _shows(hass, FRIDGE, 4)
    ids = await _pick(hass, store, Fridge=FRIDGE)
    assert (await send("temperatures"))["success"]
    assert (await send.client.receive_json())["event"] == {"places": {ids["Fridge"]: 4}}
    await _shows(hass, FRIDGE, 4, friendly_name="Another name")  # nothing new to say
    await _shows(hass, FRIDGE, 41, unit_of_measurement="°F")
    assert (await send.client.receive_json())["event"] == {"places": {ids["Fridge"]: 5}}
    await _shows(hass, FRIDGE, "unavailable")
    assert (await send.client.receive_json())["event"] == {"places": {}}


# --- Picking one ----------------------------------------------------------------------


async def test_only_a_temperature_sensor_can_be_picked(hass: HomeAssistant, store, send) -> None:
    await _shows(hass, FRIDGE, 4)
    await _shows(hass, "sensor.damp", 40, device_class="humidity", unit_of_measurement="%")
    hass.states.async_set("input_number.cold", "4", SHOWN)
    place = store.data["settings"]["locations"][1]

    async def save(**more: Any) -> dict[str, Any]:
        return await send("locations/save", locations=[{"id": place["id"], "name": place["name"], **more}])

    for wrong in ("sensor.damp", "sensor.not_there"):
        assert (await save(sensor=wrong))["error"]["translation_key"] == "not_a_thermometer"
    for wrong in ("input_number.cold", "", "sensor.A", "sensor.a\n", 4):
        assert (await save(sensor=wrong))["error"]["code"] == "invalid_format", wrong
    assert (await save(sensor=FRIDGE))["result"][0]["sensor"] == FRIDGE
    # Not sent along, as by an older page: it keeps the one it has. And it may be away when others are saved.
    assert (await save())["result"][0]["sensor"] == FRIDGE
    hass.states.async_remove(FRIDGE)
    assert (await save(sensor=FRIDGE))["success"]
    assert (await save(sensor=None))["result"][0]["sensor"] is None


async def test_the_command_for_how_cold(store, send) -> None:
    async def serve(serve_c: Any) -> dict[str, Any]:
        return await send("ingredient/serving", ingredient_id="ipa", serve_c=serve_c)

    for wrong in ([5], [5, 4], [1, 2, 3], ["4", 5], [True, 5], [-40, 5], [4, 99], 4):
        assert (await serve(wrong))["error"]["code"] == "invalid_format", wrong
    assert (await serve([4.44, 7]))["success"]
    assert store.data["ingredient_overrides"]["ipa"]["serve_c"] == [4.4, 7]
    assert (await serve(None))["success"]
    assert serving.best(store.data, "ipa") == tuple(catalog.INGREDIENTS["ipa"].get("serve_c") or serving.best(empty_data(), "ipa"))
    assert (await send("ingredient/serving", ingredient_id="nothing", serve_c=None))["error"]["translation_key"] == "not_found"


# --- For automations ------------------------------------------------------------------


async def test_too_warm(hass: HomeAssistant, store) -> None:
    await _shows(hass, FRIDGE, 5)
    ids = await _pick(hass, store, Fridge=FRIDGE)
    data = store.data
    home = next(iter(data["bars"]))
    away = bars.save_bar(data, {"name": "Away"}, None, None)["id"]
    beer = {"bar_id": home, "ingredient_id": "lager", "serve": True, "location": ids["Fridge"]}
    for more in (
        {"label": "Cold one"}, {"label": "Elsewhere", "location": ids["Shelf"]}, {"label": "Gone", "status": "out"},
        {"label": "Put away", "bar_id": away}, {"label": "For cooking", "serve": False}, {"label": "Genever", "ingredient_id": "gin"},
    ):  # fmt: skip
        bars.add_item(data, {**beer, **more}, None)
    bars.put_away(data, away, True)
    store.async_changed()
    await hass.async_block_till_done()

    def state():
        return hass.states.get("sensor.swizzle_too_warm")

    assert (state().state, state().attributes["items"]) == ("0", [])
    await _shows(hass, FRIDGE, 16)
    assert (state().state, [{k: one[k] for k in ("name", "bar", "place")} for one in state().attributes["items"]]) == (
        "1", [{"name": "Cold one", "bar": "Bar", "place": "Fridge"}]
    )
    # Not written anew for every degree.
    written = state().last_reported
    await _shows(hass, FRIDGE, 17)
    assert state().last_reported == written
    await _shows(hass, FRIDGE, "unavailable")
    assert state().state == "0"


# --- The guest page -------------------------------------------------------------------


async def test_what_a_guest_sees(hass: HomeAssistant, store, hass_client_no_auth) -> None:
    await _shows(hass, FRIDGE, 5, friendly_name="Zebra sensor")
    data = store.data
    data["settings"]["locations"][1]["name"] = "Zebra fridge"
    await _pick(hass, store, **{"Zebra fridge": FRIDGE})
    fridge = data["settings"]["locations"][1]["id"]
    home = next(iter(data["bars"]))
    for label, more in {"Lager": {"location": fridge}, "Shelved": {}, "Gin": {"ingredient_id": "gin", "location": fridge}}.items():
        bars.add_item(data, {"bar_id": home, "ingredient_id": "lager", "serve": True, "label": label, **more}, None)
    store.async_changed()
    page, visitor = OnePage(hass), await hass_client_no_auth()

    async def seen() -> dict[str, str | None]:
        response = await visitor.get(f"/api/swizzle/guest/{page.running()['code']}/data?language=en")
        text = await response.text()
        assert "Zebra" not in text and FRIDGE not in text and "some_fridge" not in text and fridge not in text
        return {one["name"]: one["temperature"] for one in json.loads(text)["entries"]}

    await page.start({})
    assert set((await seen()).values()) == {None}  # only when the host wants it
    await page.start({"cold": True})
    now = await seen()
    assert now["Lager"] == "5 °C" and {now["Shelved"], now["Gin"]} == {None}
    hass.config.units = US_CUSTOMARY_SYSTEM
    assert (await seen())["Lager"] == "41 °F"
    for state in (16, -2, "unavailable"):  # nothing a guest has to hear about
        await _shows(hass, FRIDGE, state)
        assert set((await seen()).values()) == {None}, state


# --- The store and the file -----------------------------------------------------------


OLD = json.loads((Path(__file__).parent / "fixtures" / "store_phase_5.json").read_text(encoding="utf-8"))


def _whole() -> dict[str, Any]:
    return upgrade(deepcopy(OLD["data"]), OLD["minor_version"])


@pytest.mark.parametrize("minor_version", [14, 15, 16, 17])
def test_the_store_whatever_was_merged_first(minor_version: int) -> None:
    """15 and 17 are made beside this one: a store can have come to either without ever having been at 16."""
    whole = _whole()
    was = deepcopy(whole)
    for place in was["settings"]["locations"]:
        del place["sensor"]
    for one in was["ingredients"].values():
        del one["serve_c"]
    was["something_of_15"] = {"a": 1}
    assert was["ingredients"] and upgrade(was, minor_version) == {**whole, "something_of_15": {"a": 1}}
    # What is there already is left alone.
    whole["settings"]["locations"][0]["sensor"] = FRIDGE
    next(iter(whole["ingredients"].values()))["serve_c"] = [4, 7]
    assert upgrade(deepcopy(whole), minor_version) == whole


async def test_a_store_that_came_past_without_it(hass: HomeAssistant, hass_storage) -> None:
    """At the newest version already, so Home Assistant asks for no upgrade."""
    from pytest_homeassistant_custom_component.common import MockConfigEntry

    data = _whole()
    for place in data["settings"]["locations"]:
        del place["sensor"]
    hass_storage["swizzle.data"] = {"version": 1, "minor_version": STORAGE_MINOR_VERSION, "key": "swizzle.data", "data": data}
    entry = MockConfigEntry(domain="swizzle", title="Swizzle", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert all(one["sensor"] is None for one in entry.runtime_data.store.data["settings"]["locations"])


def _file(data: dict[str, Any]) -> dict[str, Any]:
    doc = json.loads(json.dumps(outgoing.backup(data, {}, "0.5.0", datetime(2026, 12, 30, tzinfo=UTC))))
    return filed.backup(doc)[0]


def test_a_backup_brings_the_sensors_to_a_new_home() -> None:
    data = _whole()
    data["settings"]["locations"][1]["sensor"] = FRIDGE
    bars.set_serving(data, "ipa", [3.0, 5.0])
    given = _file(data)
    assert given["settings"]["locations"] == data["settings"]["locations"]
    fresh = empty_data()
    bars.ensure_start(fresh, "en")
    new, report, _ = incoming.merge(fresh, given, language="en")
    assert FRIDGE in [one["sensor"] for one in new["settings"]["locations"]]
    assert new["ingredient_overrides"]["ipa"]["serve_c"] == [3, 5] and "thermometers" not in report["settings"]


@pytest.mark.parametrize("theirs", [False, True])
def test_a_home_with_sensors_keeps_its_own_unless_told(theirs: bool) -> None:
    data = _whole()
    data["settings"]["locations"][1]["sensor"] = FRIDGE
    given = _file(data)
    name = data["settings"]["locations"][1]["name"]
    here = empty_data()
    bars.ensure_start(here, "en")
    place = next(one for one in here["settings"]["locations"] if one["name"] == name)
    place["sensor"] = FREEZER
    bars.add_item(here, {"bar_id": None, "ingredient_id": "cola"}, None)
    new, report, _ = incoming.merge(here, given, language="en", theirs=theirs)
    assert next(one for one in new["settings"]["locations"] if one["id"] == place["id"])["sensor"] == (FRIDGE if theirs else FREEZER)
    assert "thermometers" in report["settings"]


@pytest.mark.parametrize("sensor", ["light.fridge", "sensor.<b>", 4, ["sensor.a"]])
def test_a_file_with_something_else_for_a_sensor(sensor: Any) -> None:
    data = _whole()
    data["settings"]["locations"][0]["sensor"] = sensor
    with pytest.raises(Exception) as refused:
        _file(data)
    assert getattr(refused.value, "key", refused.value.args[0]) == "import_damaged"
