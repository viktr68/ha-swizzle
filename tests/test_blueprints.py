"""The ready-made automations in blueprints/automation, from the form to what is done (SPEC §8e)."""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator, Callable, Iterator
from datetime import datetime, timedelta
from pathlib import Path
import shutil
from typing import Any
from urllib.parse import quote

import pytest
from pytest_homeassistant_custom_component.common import async_capture_events, async_fire_time_changed

from homeassistant.components.automation.helpers import async_get_blueprints
from homeassistant.components.blueprint.importer import fetch_blueprint_from_url
from homeassistant.components.blueprint.models import Blueprint
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.selector import selector
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util, yaml as yaml_util

from custom_components.swizzle import bars, evenings, happenings, wants
from custom_components.swizzle.const import SETTLE

from .on_a_version.swizzle_check import things
from .pages import OnePage

ROOT = Path(__file__).parents[1]
FILES = {one.stem: one for one in (ROOT / "blueprints/automation").glob("*.yaml")}
# What has to be filled in. Everything else has a default, so that it can be left alone.
REQUIRED = {
    "swizzle_order_light": {"lights"},
    "swizzle_evening": set(),
    "swizzle_use_first": {"tell"},
    "swizzle_want_ready": {"tell"},
    "swizzle_too_warm": {"tell"},
    "swizzle_still_on": {"look_at", "tell"},
}
LAMP, BLUE, GREEN = "light.lamp", "notify.blue", "notify.green"
EVENING = "switch.swizzle_bar_evening"
NEGRONI = ("gin", "sweet_vermouth", "campari")
FRIDAY = datetime(2030, 3, 1, 12, tzinfo=dt_util.UTC)
NAME = "Zebedee"


@pytest.fixture
def folder(hass: HomeAssistant, tmp_path: Path) -> Iterator[None]:
    """A configuration folder of its own, with the blueprints where Home Assistant puts what it imports."""
    shutil.copytree(ROOT / "blueprints/automation", tmp_path / "blueprints/automation/viktr68")
    was, hass.config.config_dir = hass.config.config_dir, str(tmp_path)
    yield
    hass.config.config_dir = was


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


@pytest.fixture
def home(store) -> str:
    return next(iter(store.data["bars"]))


@pytest.fixture
def add(store, home):
    return lambda ingredient_id, **more: bars.add_item(store.data, {"bar_id": home, "ingredient_id": ingredient_id, **more}, None)["id"]


@pytest.fixture
async def there(hass: HomeAssistant, loaded_entry) -> tuple[things.Lamp, things.Phone, things.Phone]:
    assert await async_setup_component(hass, "homeassistant", {})
    assert await async_setup_component(hass, "scene", {})
    return await things.async_add(hass)


@pytest.fixture
async def use(hass: HomeAssistant, folder, there) -> AsyncIterator[Callable[..., Any]]:
    async def use(name: str, **filled_in: Any) -> None:
        config = {"alias": "Test", "id": "test", "use_blueprint": {"path": f"viktr68/{name}.yaml", "input": filled_in}}
        assert await async_setup_component(hass, "automation", {"automation": [config]})
        await hass.async_block_till_done()
        assert hass.states.get("automation.test").state == "on"

    yield use
    await hass.services.async_call("automation", "turn_off", {"entity_id": "automation.test"}, blocking=True)


async def _done(hass: HomeAssistant, waits: bool = False) -> None:
    """With `waits`, an automation is waiting for the morning: until all is done would be until then."""
    if not waits:
        return await hass.async_block_till_done()
    for _ in range(100):
        await asyncio.sleep(0)


async def _settle(hass: HomeAssistant, store: Any, waits: bool = False) -> None:
    store.async_changed()
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=SETTLE + 1))
    await _done(hass, waits)


async def _at(hass: HomeAssistant, freezer: Any, when: datetime, waits: bool = False) -> None:
    """Through midnight, which is when Swizzle looks at the days."""
    # A second late, or a clock that stands still would be at the same moment twice.
    for one in (when.replace(hour=0, minute=0, second=1), when + timedelta(seconds=1)):
        if one > dt_util.utcnow():
            freezer.move_to(one)
            async_fire_time_changed(hass, one)
            await _done(hass, waits)


async def _seconds(hass: HomeAssistant, count: int) -> None:
    """Lets the automation's own waiting pass."""
    for second in range(1, count + 1):
        await asyncio.sleep(0)
        async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=2 * second))
        await hass.async_block_till_done()


async def _turn(hass: HomeAssistant, on: bool, bar: str = "bar") -> None:
    action = "turn_on" if on else "turn_off"
    await hass.services.async_call("switch", action, {"entity_id": f"switch.swizzle_{bar}_evening"}, blocking=True)
    await hass.async_block_till_done()


def _asks(store: Any, bar_id: str) -> None:
    happenings.order_received(store, store.orders.add(bar_id, "v" * 22, "water", "ingredient_id", NAME))


def _another_bar(store: Any) -> str:
    bar_id = bars.save_bar(store.data, {"name": "Patio"}, None, None)["id"]
    store.async_changed()
    return bar_id


# --- The files ---


async def test_home_assistant_takes_every_one(hass, folder) -> None:
    assert set(FILES) == set(REQUIRED)
    assert await async_setup_component(hass, "automation", {})
    found = await async_get_blueprints(hass).async_get_blueprints()
    for name, required in REQUIRED.items():
        blueprint = found[f"viktr68/{name}.yaml"]
        assert isinstance(blueprint, Blueprint), blueprint
        assert {key for key, one in blueprint.inputs.items() if "default" not in one} == required, name
        assert blueprint.metadata["homeassistant"]["min_version"] == yaml_util.load_yaml(str(ROOT / "hacs.json"))["homeassistant"]
        assert blueprint.name.startswith("Swizzle: ") and blueprint.metadata["description"]
        # So that one that was copied by hand can be imported again too.
        assert blueprint.metadata["source_url"] == f"https://github.com/viktr68/ha-swizzle/blob/main/blueprints/automation/{name}.yaml"
        for key, one in blueprint.inputs.items():
            assert one["name"] and one["selector"], key
            if one.get("default"):
                selector(one["selector"])(one["default"])


async def test_the_readme_has_a_button_for_each(hass, aioclient_mock) -> None:
    """Where the button goes, Home Assistant finds the file and gives it the name the readme says."""
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    for name, file in FILES.items():
        address = f"https://github.com/viktr68/ha-swizzle/blob/main/blueprints/automation/{name}.yaml"
        assert f"https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url={quote(address, safe='')}" in readme
        raw = f"https://raw.githubusercontent.com/viktr68/ha-swizzle/main/blueprints/automation/{name}.yaml"
        aioclient_mock.get(raw, text=file.read_text(encoding="utf-8"))
        imported = await fetch_blueprint_from_url(hass, address)
        assert imported.suggested_filename == f"viktr68/{name}"
        assert imported.blueprint.metadata["source_url"] == address


# --- A light when a guest asks for something ---


@pytest.mark.parametrize("before", [0, 77])
async def test_the_light_blinks_and_is_as_it_was(hass, store, home, there, use, before) -> None:
    lamp, *_ = there
    if before:
        await hass.services.async_call("light", "turn_on", {"entity_id": LAMP, "brightness": before}, blocking=True)
        lamp.told.clear()
    await use("swizzle_order_light", lights=[LAMP], times=2)
    _asks(store, home)
    await asyncio.sleep(0)
    _asks(store, home)  # while it blinks: no second round
    await _seconds(hass, 6)
    assert lamp.told == [255, 0, 255, 0, *([before] if before else [])]
    assert not hass.states.async_all("scene")
    _asks(store, home)
    await _seconds(hass, 6)
    assert len(lamp.told) == (10 if before else 8)


async def test_the_light_blinks_for_one_bar(hass, store, home, there, use) -> None:
    lamp, *_ = there
    patio = _another_bar(store)
    await use("swizzle_order_light", lights=[LAMP], bar="Patio")
    _asks(store, home)
    await _seconds(hass, 8)
    assert not lamp.told
    _asks(store, patio)
    await _seconds(hass, 8)
    assert lamp.told == [255, 0] * 3


async def test_a_light_that_cant_be_reached(hass, store, home, there, use, caplog) -> None:
    lamp, *_ = there
    lamp.reach(False)
    await use("swizzle_order_light", lights=[LAMP, "light.gone"])
    _asks(store, home)
    await _seconds(hass, 8)
    assert not lamp.told and not hass.states.async_all("scene")
    assert "light.gone" not in caplog.text


async def test_a_real_order_leaves_no_name(hass, store, home, there, use, add, hass_client_no_auth, hass_ws_client) -> None:
    from .test_happenings import NAME as GUEST  # noqa: PLC0415
    from .test_orders import Phone  # noqa: PLC0415

    lamp, *_ = there
    await use("swizzle_order_light", lights=[LAMP])
    page = OnePage(hass)
    for one in NEGRONI:
        add(one)
    store.async_changed()
    await page.start({"orders": True})
    seen = async_capture_events(hass, "call_service")
    await Phone(await hass_client_no_auth(), page).order("negroni.classic", GUEST)
    await _seconds(hass, 8)
    assert lamp.told == [255, 0] * 3
    client = await hass_ws_client()
    await client.send_json_auto_id({"type": "trace/contexts"})
    runs = (await client.receive_json())["result"]
    for run in runs.values():
        await client.send_json_auto_id({"type": "trace/get", **{key: run[key] for key in ("domain", "item_id", "run_id")}})
        trace = await client.receive_json()
        assert "Negroni" in str(trace) and GUEST not in str(trace) and page.running()["code"] not in str(trace)
    assert runs and GUEST not in str(seen)


# --- An evening ---

START, END = [{"event": "it_started"}], [{"event": "it_ended"}]


@pytest.fixture
def ran(hass) -> list[str]:
    ran: list[str] = []
    for one in ("it_started", "it_ended"):
        hass.bus.async_listen(one, lambda event: ran.append(event.event_type))
    return ran


async def test_an_evening_starts_and_ends(hass, there, use, ran) -> None:
    lamp, *_ = there
    await hass.services.async_call("light", "turn_on", {"entity_id": LAMP, "brightness": 77}, blocking=True)
    dim = {"action": "light.turn_on", "target": {"entity_id": LAMP}, "data": {"brightness": 10}}
    await use("swizzle_evening", at_the_start=[dim, *START], lights=[LAMP], at_the_end=END)
    await _turn(hass, True)
    assert (ran, lamp.brightness) == (["it_started"], 10)
    await _turn(hass, False)
    assert (ran, lamp.brightness) == (["it_started", "it_ended"], 77)
    assert not hass.states.async_all("scene")


async def test_an_evening_with_everything_left_empty(hass, there, use, caplog) -> None:
    lamp, *_ = there
    await use("swizzle_evening")
    await _turn(hass, True)
    await _turn(hass, False)
    assert not lamp.told and not [one for one in caplog.records if one.levelname in ("WARNING", "ERROR") and ("automation" in one.name or "scene" in one.name)]


async def test_evenings_at_two_bars_are_over_with_the_last(hass, store, there, use, ran) -> None:
    lamp, *_ = there
    _another_bar(store)
    await hass.async_block_till_done()
    lights_on = {"action": "light.turn_on", "target": {"entity_id": LAMP}}
    await use("swizzle_evening", at_the_start=[lights_on, *START], lights=[LAMP], at_the_end=END)
    await _turn(hass, True)
    await _turn(hass, True, "patio")
    await _turn(hass, False)
    assert ran == ["it_started"] * 2 and lamp.is_on
    await _turn(hass, False, "patio")
    # As before the first of them.
    assert ran == [*["it_started"] * 2, "it_ended"] and not lamp.is_on


async def test_an_evening_at_one_bar(hass, store, there, use, ran) -> None:
    _another_bar(store)
    await hass.async_block_till_done()
    await use("swizzle_evening", at_the_start=START, at_the_end=END, bar="patio")
    await _turn(hass, True)
    await _turn(hass, True, "patio")
    await _turn(hass, False, "patio")
    assert ran == ["it_started", "it_ended"]
    await _turn(hass, False)
    assert ran == ["it_started", "it_ended"]


async def test_the_end_stops_the_start(hass, there, use, ran) -> None:
    await use("swizzle_evening", at_the_start=[{"delay": {"minutes": 10}}, *START], at_the_end=END)
    await hass.services.async_call("switch", "turn_on", {"entity_id": EVENING}, blocking=True)
    await asyncio.sleep(0)
    await hass.services.async_call("switch", "turn_off", {"entity_id": EVENING}, blocking=True)
    await hass.async_block_till_done()
    assert ran == ["it_ended"]


async def test_an_evening_nobody_ends(hass, there, use, ran, freezer) -> None:
    await use("swizzle_evening", at_the_end=END)
    await _turn(hass, True)
    await _at(hass, freezer, dt_util.utcnow() + evenings.LONGEST + timedelta(seconds=1))
    assert ran == ["it_ended"]


async def test_an_evening_that_is_deleted(hass, store, home, there, use, ran, hass_ws_client) -> None:
    await use("swizzle_evening", at_the_end=END)
    await _turn(hass, True)
    client = await hass_ws_client()
    on = evenings.on_at(store.data, home, dt_util.utcnow())
    await client.send_json_auto_id({"type": "swizzle/evening/delete", "evening_id": on["id"]})
    assert (await client.receive_json())["success"]
    await hass.async_block_till_done()
    assert ran == ["it_ended"]
    await client.close()


async def test_what_was_kept_and_never_put_back_is_too_old(hass, there, use, freezer) -> None:
    lamp, *_ = there
    await use("swizzle_evening", lights=[LAMP])
    await _turn(hass, True)
    await hass.services.async_call("automation", "turn_off", {"entity_id": "automation.test"}, blocking=True)
    await _turn(hass, False)
    await hass.services.async_call("automation", "turn_on", {"entity_id": "automation.test"}, blocking=True)
    await hass.services.async_call("light", "turn_on", {"entity_id": LAMP, "brightness": 77}, blocking=True)
    freezer.tick(timedelta(hours=25))
    await _turn(hass, True)
    await _turn(hass, False)
    assert lamp.is_on and lamp.brightness == 77


# --- Told on a phone ---


async def test_use_these_first(hass, store, add, there, use, freezer) -> None:
    _, blue, green = there
    freezer.move_to(FRIDAY)
    zone = dt_util.get_default_time_zone()
    at_four = datetime(2030, 3, 1, 16, tzinfo=zone)
    await use("swizzle_use_first", tell=[BLUE, GREEN])
    await _at(hass, freezer, at_four)
    assert not blue.got  # nothing is close to its day
    day = lambda days: (at_four.date() + timedelta(days=days)).isoformat()  # noqa: E731
    add("cola", best_before=day(300))
    add("lime_juice", best_before=day(-3))
    add("campari", label="1800, 1942", best_before=day(9))
    await _settle(hass, store)
    for days in range(1, 7):
        await _at(hass, freezer, at_four + timedelta(days=days))
    assert not blue.got  # not on the other days
    await _at(hass, freezer, at_four + timedelta(days=7))
    assert blue.got == green.got == [("Use these first", "1800, 1942")]
    # With several bars in use it says at which. What they share is at none.
    _another_bar(store)
    add("orange_juice", best_before=day(15), bar_id=None)
    add("grapefruit_juice", best_before=day(16))
    await _settle(hass, store)
    for days in range(8, 15):
        await _at(hass, freezer, at_four + timedelta(days=days))
    assert blue.got[1:] == [("Use these first", "Orange juice, Grapefruit juice (Bar)")]


async def test_use_these_first_on_chosen_days(hass, add, store, there, use, freezer) -> None:
    _, blue, green = there
    freezer.move_to(FRIDAY)
    zone = dt_util.get_default_time_zone()
    add("orange_juice", best_before="2030-03-04")
    await _settle(hass, store)
    await use("swizzle_use_first", tell=[GREEN], days=["sat", "sun"], time="09:30:00", title="Ta detta först")
    for day in range(1, 4):
        await _at(hass, freezer, datetime(2030, 3, day, 9, 30, tzinfo=zone))
    assert green.got == [("Ta detta först", "Orange juice")] * 2 and not blue.got


async def test_a_drink_you_want(hass, store, add, there, use) -> None:
    _, blue, green = there
    await use("swizzle_want_ready", tell=[BLUE, GREEN])
    for drink in ("negroni", "americano"):
        wants.add(store.data, {"drink_id": drink}, None)
    await _settle(hass, store)
    assert not blue.got
    for one in (*NEGRONI, "soda_water"):
        add(one)
    await _settle(hass, store)
    # One bottle too many for one message: each drink has its own.
    assert sorted(blue.got) == sorted(green.got) == [("You can make this now", "Americano"), ("You can make this now", "Negroni")]


async def test_a_drink_you_want_at_one_of_two_bars(hass, store, add, there, use) -> None:
    _, blue, _ = there
    patio = _another_bar(store)
    await use("swizzle_want_ready", tell=[BLUE], title="Nu går det")
    wants.add(store.data, {"drink_id": "negroni"}, None)
    await _settle(hass, store)
    for one in NEGRONI:
        add(one, bar_id=patio)
    await _settle(hass, store)
    assert blue.got == [("Nu går det", "Negroni (Patio)")]


async def test_too_warm_for_a_while(hass, store, home, add, there, use, freezer) -> None:
    _, blue, _ = there
    places = store.data["settings"]["locations"]
    bars.save_locations(store.data, [{**one, "sensor": "sensor.fridge"} if one["name"] == "Fridge" else one for one in places])
    fridge = next(one["id"] for one in places if one["name"] == "Fridge")
    for label in ("Hop Garden", "Old Mill"):
        add("lager", label=label, serve=True, location=fridge)

    async def it_is(degrees: int) -> None:
        about = {"device_class": "temperature", "unit_of_measurement": "°C"}
        hass.states.async_set("sensor.fridge", str(degrees), about, force_update=True)
        store.async_changed()
        await hass.async_block_till_done()

    await it_is(5)
    await use("swizzle_too_warm", tell=[BLUE])
    assert hass.states.get("sensor.swizzle_too_warm").state == "0"
    await it_is(20)
    assert hass.states.get("sensor.swizzle_too_warm").state == "2"
    await _at(hass, freezer, dt_util.utcnow() + timedelta(minutes=10))
    await it_is(5)  # only the door
    await _at(hass, freezer, dt_util.utcnow() + timedelta(minutes=40))
    assert not blue.got
    await it_is(20)
    await _at(hass, freezer, dt_util.utcnow() + timedelta(minutes=29))
    assert not blue.got
    await _at(hass, freezer, dt_util.utcnow() + timedelta(minutes=2))
    assert blue.got == [("Too warm", "Hop Garden (Fridge), Old Mill (Fridge)")]
    await _at(hass, freezer, dt_util.utcnow() + timedelta(hours=2))
    assert len(blue.got) == 1


async def test_one_without_titles_and_one_that_fails(hass, store, add, there, use) -> None:
    _, blue, _ = there
    speaker, broken = things.Phone("speaker", titles=False), things.Phone("broken")

    async def fails(message: str, title: str | None = None) -> None:
        raise HomeAssistantError("Not there")

    broken.async_send_message = fails
    await hass.data["notify"].async_add_entities([speaker, broken])
    await use("swizzle_want_ready", tell=["notify.broken", "notify.gone", "notify.speaker", BLUE])
    wants.add(store.data, {"drink_id": "negroni"}, None)
    await _settle(hass, store)
    for one in NEGRONI:
        add(one)
    await _settle(hass, store)
    assert [message for _, message in speaker.got] == ["You can make this now: Negroni"]
    assert blue.got == [("You can make this now", "Negroni")]


@pytest.mark.parametrize("still", [True, False])
async def test_a_drink_you_want_in_quiet_hours(hass, store, add, there, use, freezer, still) -> None:
    _, blue, _ = there
    zone = dt_util.get_default_time_zone()
    freezer.move_to(datetime(2030, 3, 1, 23, tzinfo=zone))
    await use("swizzle_want_ready", tell=[BLUE], quiet_enabled=True)
    wants.add(store.data, {"drink_id": "negroni"}, None)
    await _settle(hass, store)
    ids = [add(one) for one in NEGRONI]
    await _settle(hass, store, waits=True)
    assert not blue.got
    if not still:
        bars.save_item(store.data, {"status": "out"}, ids[0], None)
        await _settle(hass, store, waits=True)
    await _at(hass, freezer, datetime(2030, 3, 2, 7, tzinfo=zone), waits=True)
    assert blue.got == ([("You can make this now", "Negroni")] if still else [])


@pytest.mark.parametrize("still", [True, False])
async def test_too_warm_in_quiet_hours(hass, store, add, there, use, freezer, still) -> None:
    _, blue, _ = there
    zone = dt_util.get_default_time_zone()
    freezer.move_to(datetime(2030, 3, 1, 23, tzinfo=zone))
    places = store.data["settings"]["locations"]
    bars.save_locations(store.data, [{**one, "sensor": "sensor.fridge"} if one["name"] == "Fridge" else one for one in places])
    add("lager", label="Hop Garden", serve=True, location=next(one["id"] for one in places if one["name"] == "Fridge"))

    async def it_is(degrees: int) -> None:
        about = {"device_class": "temperature", "unit_of_measurement": "°C"}
        hass.states.async_set("sensor.fridge", str(degrees), about, force_update=True)
        store.async_changed()
        await _done(hass, waits=True)

    await use("swizzle_too_warm", tell=[BLUE], quiet_enabled=True, quiet_start="22:30:00", quiet_end="06:30:00")
    await it_is(20)
    await _at(hass, freezer, datetime(2030, 3, 1, 23, 40, tzinfo=zone), waits=True)
    assert not blue.got
    await it_is(20 if still else 5)
    await _at(hass, freezer, datetime(2030, 3, 2, 6, 30, tzinfo=zone), waits=True)
    assert blue.got == ([("Too warm", "Hop Garden (Fridge)")] if still else [])


async def test_still_on_late(hass, store, there, use, freezer) -> None:
    _, blue, _ = there
    freezer.move_to(FRIDAY)
    zone = dt_util.get_default_time_zone()
    _another_bar(store)
    await hass.async_block_till_done()
    page = "binary_sensor.swizzle_bar_guest_page"
    await use("swizzle_still_on", look_at=[EVENING, page], tell=[BLUE])
    await _turn(hass, True, "patio")  # not one that was picked
    await _at(hass, freezer, datetime(2030, 3, 2, 1, tzinfo=zone))
    assert not blue.got
    await _at(hass, freezer, datetime(2030, 3, 2, 20, tzinfo=zone))
    await _turn(hass, True)
    await OnePage(hass).start({})
    await hass.async_block_till_done()
    code = OnePage(hass).running()["code"]
    await _at(hass, freezer, datetime(2030, 3, 3, 1, tzinfo=zone))
    ((title, message),) = blue.got
    assert title == "Still on" and "Bar Evening" in message and code not in message
