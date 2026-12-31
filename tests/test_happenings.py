"""Swizzle's own triggers and conditions, as an automation uses them (SPEC §8d)."""

from __future__ import annotations

from datetime import timedelta
import json
import logging
from pathlib import Path
from typing import Any
from unittest.mock import patch

import pytest
from pytest_homeassistant_custom_component.common import async_capture_events, async_fire_time_changed
import yaml

from homeassistant.const import MATCH_ALL
from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util

from custom_components.swizzle import bars, batches, evenings, menus, wants
from custom_components.swizzle.condition import CONDITIONS
from custom_components.swizzle.const import DOMAIN, SETTLE
from custom_components.swizzle.trigger import TRIGGERS

from .pages import OnePage

HERE = Path(__file__).parents[1] / "custom_components/swizzle"
NAME = "Zebedee"
NEGRONI = "negroni.classic"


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
def fired(hass: HomeAssistant) -> list[Any]:
    return async_capture_events(hass, "it_ran")


async def _automate(hass: HomeAssistant, trigger: Any, condition: Any = None) -> None:
    config = {
        "alias": "Test", "id": "test", "triggers": trigger, "conditions": condition or [],
        "actions": [{"event": "it_ran", "event_data": {"trigger": "{{ trigger }}"}}],
    }
    assert await async_setup_component(hass, "automation", {"automation": [config]})
    await hass.async_block_till_done()
    assert hass.states.get("automation.test").state == "on"


async def _on(hass: HomeAssistant, name: str, **options: Any) -> None:
    await _automate(hass, {"trigger": f"{DOMAIN}.{name}", **({"options": options} if options else {})})


def _told(fired: list[Any]) -> list[dict[str, Any]]:
    basics = ("platform", "alias", "id", "idx", "description")
    return [{key: value for key, value in one.data["trigger"].items() if key not in basics} for one in fired]


async def _settle(hass: HomeAssistant, store: Any, seconds: float = SETTLE + 1) -> None:
    store.async_changed()
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=seconds))
    await hass.async_block_till_done()


# --- What the editor needs ---


def test_every_one_has_a_name_an_icon_and_its_fields() -> None:
    texts = json.loads((HERE / "translations/en.json").read_text(encoding="utf-8"))
    icons = json.loads((HERE / "icons.json").read_text(encoding="utf-8"))
    for kind, there in (("triggers", TRIGGERS), ("conditions", CONDITIONS)):
        described = yaml.safe_load((HERE / f"{kind}.yaml").read_text(encoding="utf-8"))
        described = {key: value for key, value in described.items() if not key.startswith(".")}
        assert set(described) == set(there) == set(texts[kind]) == set(icons[kind])
        for key, one in described.items():
            fields = set((one or {}).get("fields", {}))
            assert fields == set(texts[kind][key].get("fields", {})), key
            takes = set(TRIGGERS[key].narrowed_by) if kind == "triggers" else {"bar", *map(str, CONDITIONS[key].asks)}
            assert fields == takes, key


async def test_the_editor_is_given_them(hass, loaded_entry, hass_ws_client) -> None:
    assert await async_setup_component(hass, "automation", {})
    client = await hass_ws_client()
    for kind, there in (("trigger", TRIGGERS), ("condition", CONDITIONS)):
        await client.send_json_auto_id({"type": f"{kind}_platforms/subscribe"})
        assert (await client.receive_json())["success"]
        told = (await client.receive_json())["event"]
        assert {f"{DOMAIN}.{one}" for one in there} <= set(told)


# --- Triggers ---


@pytest.fixture
async def order(hass, store, add, home, hass_client_no_auth):
    """What a guest does on the page."""
    from .test_orders import Phone  # noqa: PLC0415

    for one in ("gin", "sweet_vermouth", "campari"):
        add(one)
    beer = add("ipa", label="Hop Garden", serve=True, count=6)
    entries = [{"version_id": NEGRONI}, {"item_id": beer}, {"ingredient_id": "water"}]
    menu = menus.save(store.data, {"name": "Tonight", "entries": entries}, None, None)["id"]
    store.async_changed()
    page = OnePage(hass)
    await page.start({"orders": True, "menu_id": menu})
    phone = Phone(await hass_client_no_auth(), page)

    async def send(entry_id: str = NEGRONI) -> str:
        order_id = await phone.order(beer if entry_id == "beer" else entry_id, NAME)
        await hass.async_block_till_done()
        return order_id

    send.beer = beer
    return send


async def test_a_guest_asks_for_something(hass, store, home, order, fired) -> None:
    await _on(hass, "order_received")
    for one in (NEGRONI, "beer", "water"):
        await order(one)
    at = {"bar_id": home, "bar": "Bar"}
    nothing = dict.fromkeys(("drink_id", "drink", "item_id", "item"))
    assert _told(fired) == [
        {**nothing, "drink_id": "negroni", "drink": "Negroni", "water": False, **at},
        {**nothing, "item_id": order.beer, "item": "Hop Garden", "water": False, **at},
        {**nothing, "water": True, **at},
    ]


async def test_the_guests_name_is_nowhere(hass, store, home, order, fired, hass_ws_client, caplog) -> None:
    """The hard rule: not in a state, an event, the trigger's data, a trace or the log."""
    caplog.set_level(logging.DEBUG)
    events = async_capture_events(hass, MATCH_ALL)
    await _on(hass, "order_received", bar="Bar")
    await order()
    client = await hass_ws_client()
    await client.send_json_auto_id({"type": "trace/list", "domain": "automation", "item_id": "test"})
    (run,) = (await client.receive_json())["result"]
    await client.send_json_auto_id({"type": "trace/get", "domain": "automation", "item_id": "test", "run_id": run["run_id"]})
    trace = await client.receive_json()
    assert trace["success"] and "Negroni" in json.dumps(trace)
    seen = {
        "states": [one.as_dict() for one in hass.states.async_all()],
        "events": [one.as_dict() for one in events],
        "trace": trace,
        "log": caplog.text,
        "ran": _told(fired),
    }
    code = OnePage(hass).running()["code"]
    for what, one in seen.items():
        assert NAME not in json.dumps(one, default=str), what
    for what in ("states", "events", "trace", "ran"):
        assert code not in json.dumps(seen[what], default=str), what
    assert len(fired) == 1


async def test_only_at_the_bar_named(hass, store, home, order, fired) -> None:
    patio = bars.save_bar(store.data, {"name": "Patio"}, None, None)["id"]
    store.async_changed()
    await _automate(hass, [{"trigger": "swizzle.order_received", "options": {"bar": one}, "id": one} for one in ("Patio", "bar", home)])
    await order()
    assert len(fired) == 2
    # Its new name counts from now on, and one put away isn't an error.
    bars.save_bar(store.data, {"name": "Bar"}, patio, None)
    bars.save_bar(store.data, {"name": "Den"}, home, None)
    bars.put_away(store.data, patio, True)
    await order()
    assert len(fired) == 3


async def test_a_name_that_fits_nothing_is_in_the_trace(hass, store, order, fired, hass_ws_client) -> None:
    await _on(hass, "order_received", bar="Attic")
    await order()
    assert not fired
    client = await hass_ws_client()
    await client.send_json_auto_id({"type": "trace/list", "domain": "automation", "item_id": "test"})
    traces = (await client.receive_json())["result"]
    assert len(traces) == 1
    await client.send_json_auto_id({"type": "trace/get", "domain": "automation", "item_id": "test", "run_id": traces[0]["run_id"]})
    assert "Attic" in json.dumps(await client.receive_json())


async def test_a_drink_is_made(hass, store, home, add, fired, hass_ws_client) -> None:
    for one in ("gin", "sweet_vermouth", "campari"):
        add(one)
    store.async_changed()
    events = async_capture_events(hass, "swizzle_pour_logged")
    await _automate(hass, [{"trigger": "swizzle.drink_made", "options": {"drink": one}} for one in ("Negroni", "Daiquiri")])
    client = await hass_ws_client()
    await client.send_json_auto_id({"type": "swizzle/pour/log", "version_id": NEGRONI, "bar_id": home})
    assert (await client.receive_json())["success"]
    await hass.async_block_till_done()
    assert _told(fired) == [events[0].data]


async def test_evenings(hass, store, home, fired, hass_ws_client, freezer) -> None:
    await _automate(hass, [{"trigger": f"swizzle.evening_{one}", "id": one} for one in ("started", "ended")])
    ids = lambda: [one.data["trigger"]["id"] for one in fired]  # noqa: E731
    client = await hass_ws_client()

    async def send(command: str, **values: Any) -> Any:
        await client.send_json_auto_id({"type": f"swizzle/{command}", **values})
        reply = await client.receive_json()
        assert reply["success"], reply
        await hass.async_block_till_done()
        freezer.tick(60)
        return reply["result"]

    evening = await send("evening/save", bar_id=home, name="Friends")
    assert _told(fired) == [{"evening_id": evening["id"], "name": "Friends", "bar_id": home, "bar": "Bar"}]
    await send("evening/save", evening_id=evening["id"], name="Old friends")
    assert ids() == ["started"]
    await send("evening/end", evening_id=evening["id"])
    await send("evening/end", evening_id=evening["id"])
    assert ids() == ["started", "ended"]
    # Put in afterwards, corrected and deleted: nothing went on or off.
    then = dt_util.utcnow() - timedelta(days=3)
    past = await send("evening/save", bar_id=home, started_at=then.isoformat(), ended_at=(then + timedelta(hours=3)).isoformat())
    await send("evening/save", evening_id=past["id"], ended_at=(then + timedelta(hours=4)).isoformat())
    await send("evening/delete", evening_id=past["id"])
    assert ids() == ["started", "ended"]
    # Deleted while it is on, it is over.
    on = await send("evening/save", bar_id=home)
    await send("evening/delete", evening_id=on["id"])
    assert ids() == ["started", "ended"] * 2
    # From a plan, and from the switch.
    plan = await send("plan/save", name="Party", bar_id=home, starts_at=dt_util.utcnow().isoformat())
    await send("plan/start", plan_id=plan["id"])
    assert ids()[4:] == ["started"]
    await hass.services.async_call("switch", "turn_off", {"entity_id": "switch.swizzle_bar_evening"}, blocking=True)
    freezer.tick(60)
    await hass.services.async_call("switch", "turn_on", {"entity_id": "switch.swizzle_bar_evening"}, blocking=True)
    await hass.async_block_till_done()
    assert ids()[4:] == ["started", "ended", "started"]


async def test_an_evening_nobody_ends(hass, store, home, fired) -> None:
    await _on(hass, "evening_ended")
    evenings.save(store.data, {"bar_id": home}, None, None, dt_util.utcnow())
    store.async_changed()
    later = dt_util.utcnow() + evenings.LONGEST + timedelta(seconds=1)
    with patch("homeassistant.util.dt.utcnow", return_value=later):
        async_fire_time_changed(hass, later)
        await hass.async_block_till_done()
    assert len(fired) == 1
    assert hass.states.get("switch.swizzle_bar_evening").state == "off"


async def test_something_runs_out(hass, store, home, add, fired) -> None:
    gin, spare = add("gin", label="Tanqueray"), add("campari", bottles=2)
    egg = add("egg", bar_id=None)
    was_out = add("rum", status="out")
    await _settle(hass, store)
    fired.clear()
    await _on(hass, "ran_out", bar="Bar")
    # A slip of the thumb is undone within the ten seconds.
    bars.save_item(store.data, {"status": "out"}, gin, None)
    store.async_changed()
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=SETTLE - 2))
    await hass.async_block_till_done()
    bars.save_item(store.data, {"status": "have"}, gin, None)
    await _settle(hass, store)
    assert not fired
    for one in (gin, egg):
        bars.save_item(store.data, {"status": "out"}, one, None)
    await _settle(hass, store)
    await _settle(hass, store)
    assert sorted(_told(fired), key=lambda one: one["item"]) == [
        {"item_id": egg, "item": "Eggs", "ingredient_id": "egg", "ingredient": "Eggs", "bar_id": None, "bar": None},
        {"item_id": gin, "item": "Tanqueray", "ingredient_id": "gin", "ingredient": "Gin", "bar_id": home, "bar": "Bar"},
    ]
    assert was_out not in str(_told(fired)) and spare not in str(_told(fired))


async def test_close_to_its_last_good_day(hass, store, home, add, fired) -> None:
    await _on(hass, "close_to_best_before")
    today = dt_util.now().date()
    day = lambda days: (today + timedelta(days=days)).isoformat()  # noqa: E731
    juice = add("orange_juice", best_before=day(1))
    add("cola", best_before=day(300))
    add("lime_juice", best_before=day(-3))
    await _settle(hass, store)
    assert [(one["item_id"], one["until"], one["bar"]) for one in _told(fired)] == [(juice, day(1), "Bar")]
    # Once for each purchase.
    bars.save_item(store.data, {"label": "x"}, juice, None)
    await _settle(hass, store)
    assert len(fired) == 1
    bars.save_item(store.data, {"best_before": day(2)}, juice, None)
    await _settle(hass, store)
    assert len(fired) == 2


async def test_a_drink_on_the_list_can_be_made(hass, store, add, fired) -> None:
    events = async_capture_events(hass, "swizzle_want_ready")
    await _on(hass, "want_ready")
    wants.add(store.data, {"drink_id": "negroni"}, None)
    await _settle(hass, store)
    assert not fired
    for one in ("gin", "sweet_vermouth", "campari"):
        add(one)
    await _settle(hass, store)
    assert _told(fired) == [events[0].data]


async def test_what_was_so_already_is_no_news(hass, loaded_entry, store, home, add, fired) -> None:
    """A restart: everything that could be told is so already."""
    today = dt_util.now().date()
    add("rum", status="out")
    add("orange_juice", best_before=today.isoformat())
    evenings.save(store.data, {"bar_id": home}, None, None, dt_util.utcnow())
    store.async_changed()
    names = [one for one in TRIGGERS if one not in ("want_ready", "drink_made")]
    await _automate(hass, [{"trigger": f"swizzle.{one}"} for one in names])
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    assert await hass.config_entries.async_setup(loaded_entry.entry_id)
    await hass.async_block_till_done()
    now = loaded_entry.runtime_data.store
    await _settle(hass, now)
    assert now.data["evenings"] and hass.states.get("switch.swizzle_bar_evening").state == "on"
    assert not fired


async def test_a_file_is_no_news(hass, store, home, add, fired) -> None:
    from custom_components.swizzle.const import SIGNAL_REPLACED  # noqa: PLC0415
    from homeassistant.helpers.dispatcher import async_dispatcher_send  # noqa: PLC0415

    await _on(hass, "ran_out")
    add("rum", status="out")
    async_dispatcher_send(hass, SIGNAL_REPLACED)
    await _settle(hass, store)
    assert not fired


# --- Conditions ---


async def _is(hass: HomeAssistant, name: str, **options: Any) -> Any:
    """True, False, or the text of the error."""
    from homeassistant.exceptions import HomeAssistantError  # noqa: PLC0415
    from homeassistant.helpers import condition  # noqa: PLC0415

    config = {"condition": f"{DOMAIN}.{name}", **({"options": options} if options else {})}
    config = await condition.async_validate_condition_config(hass, condition.cv.CONDITION_SCHEMA(config))
    check = await condition.async_from_config(hass, config)
    try:
        return check.async_check() if hasattr(check, "async_check") else check(hass)
    except HomeAssistantError as err:
        return str(err)


async def test_an_evening_is_on(hass, store, home) -> None:
    patio = bars.save_bar(store.data, {"name": "Patio"}, None, None)["id"]
    store.async_changed()
    assert await _is(hass, "evening_is_on") is False
    evening = evenings.save(store.data, {"bar_id": patio}, None, None, dt_util.utcnow())
    assert [await _is(hass, "evening_is_on", **one) for one in ({}, {"bar": "patio"}, {"bar": home}, {"bar": ""})] == [True, True, False, True]
    assert "Attic" in await _is(hass, "evening_is_on", bar="Attic")
    evenings.end(store.data, evening["id"], dt_util.utcnow())
    assert await _is(hass, "evening_is_on") is False


async def test_a_drink_can_be_made(hass, store, home, add) -> None:
    patio = bars.save_bar(store.data, {"name": "Patio"}, None, None)["id"]
    store.async_changed()
    assert await _is(hass, "can_be_made", drink="Negroni") is False
    for one in ("gin", "sweet_vermouth", "aperol"):
        add(one)
    store.async_changed()
    assert await _is(hass, "can_be_made", drink="Negroni") is False
    bars.set_swaps(store.data, "campari", ["aperol"])
    store.async_changed()
    assert await _is(hass, "can_be_made", drink="negroni") is True
    assert [await _is(hass, "can_be_made", drink="Negroni", bar=one) for one in ("Bar", "Patio")] == [True, False]
    batches.make(store.data, NEGRONI, patio, 5, "ice", 0.05, [], None, dt_util.utcnow())
    store.async_changed()
    assert await _is(hass, "can_be_made", drink="Negroni", bar="Patio") is True
    assert "Nogroni" in await _is(hass, "can_be_made", drink="Nogroni")


async def test_something_is_in_stock(hass, store, home, add) -> None:
    patio = bars.save_bar(store.data, {"name": "Patio"}, None, None)["id"]
    gin = add("london_dry_gin", label="Tanqueray")
    add("lemon")
    add("aperol")
    bars.set_swaps(store.data, "campari", ["aperol"])
    store.async_changed()
    have = lambda item, **more: _is(hass, "in_stock", item=item, **more)  # noqa: E731
    # A kind of it counts, as does what is made from what is there. What may stand in for it doesn't.
    assert [await have(one) for one in ("Gin", "Tanqueray", "Lemon juice", "Campari", "Aperol", "Vodka", gin)] == [
        True, True, True, False, True, False, True,
    ]
    assert [await have("Gin", bar=one) for one in ("Bar", "Patio")] == [True, False]
    bars.save_item(store.data, {"status": "out"}, gin, None)
    store.async_changed()
    assert [await have(one) for one in ("Gin", "Tanqueray")] == [False, False]
    bars.save_item(store.data, {"status": "have"}, gin, None)
    bars.put_away(store.data, home, True)
    store.async_changed()
    assert patio and await have("Gin") is False
    assert "Flubber" in await have("Flubber")


async def test_without_swizzle_it_is_an_error_and_not_a_no(hass, loaded_entry) -> None:
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    for name, options in (("evening_is_on", {}), ("can_be_made", {"drink": "Negroni"}), ("in_stock", {"item": "Gin"})):
        assert isinstance(await _is(hass, name, **options), str)


@pytest.mark.parametrize("name", ["can_be_made", "in_stock"])
async def test_the_editor_is_told_what_is_missing(hass, loaded_entry, name) -> None:
    import voluptuous as vol  # noqa: PLC0415

    for options in ({}, {"bar": "Bar"}, {"nope": 1}):
        with pytest.raises(vol.Invalid):
            await _is(hass, name, **options)
