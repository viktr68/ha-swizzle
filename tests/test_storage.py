"""Store tests: first run, persistence, migrations."""

from __future__ import annotations

from copy import deepcopy
import json
from pathlib import Path
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_fire_time_changed,
)

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.util.unit_system import US_CUSTOMARY_SYSTEM

from custom_components.swizzle import catalog, guest
from custom_components.swizzle.bars import ITEM_DEFAULTS
from custom_components.swizzle.const import (
    DOMAIN,
    STORAGE_KEY,
    STORAGE_MINOR_VERSION,
    STORAGE_VERSION,
)
from custom_components.swizzle.storage import empty_data, upgrade


def _started(data: dict[str, Any]) -> dict[str, Any]:
    """Check the bar and the places every home starts with, and return the rest."""
    data = {**data, "settings": dict(data["settings"])}
    assert [(b["name"], b["icon"], b["away"]) for b in data["bars"].values()] == [
        ("Bar", "mdi:glass-cocktail", False)
    ]
    assert [p["name"] for p in data["settings"].pop("locations")] == ["Shelf", "Fridge", "Freezer"]
    return {**data, "bars": {}}


def _with_16(old: dict[str, Any]) -> dict[str, Any]:
    """What minor version 16 adds to what was there, and nothing else (SPEC §6c). And 18: a favourite is a version.
    And 20: what is kept out of drinks, and how something is served as it is (SPEC §4a).
    And 21: what is made at home (SPEC §6d)."""
    new = deepcopy(old)
    house = {one["drink_id"]: one["id"] for one in reversed([*new["versions"].values()])}
    house |= {one: drink["house_version_id"] for one, drink in new["drink_overrides"].items() if drink.get("house_version_id")}
    house |= {one: drink["house_version_id"] for one, drink in new["drinks"].items() if drink.get("house_version_id")}
    for user_id, ids in new.get("favourites", {}).items():
        new["favourites"][user_id] = [one if one in new["versions"] or "." in one else house.get(one, f"{one}.classic") for one in ids]
    for place in new["settings"]["locations"]:
        place["sensor"] = None
    for one in new["ingredients"].values():
        one["serve_c"] = one["homemade"] = None
    for one in new["items"].values():
        one.update(unmixed=False, ways=None, homemade=False)  # 20 and 21
    return new


NEW_IN_6 = ("size_ml", "remaining_ml", "empty_g", "full_g", "amount_at", "photo_ids")
NEW_IN_7 = {"flavoured": False, "fresh_days": None, "substitutes": []}  # of an own ingredient
RYE = {**ITEM_DEFAULTS, "id": "i1", "ingredient_id": "rye_whiskey", "label": "Rye"}


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, title="Swizzle", data={})
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def test_first_run_writes_a_store_with_one_bar(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    saved = hass_storage[STORAGE_KEY]
    assert saved["version"] == STORAGE_VERSION
    assert saved["minor_version"] == STORAGE_MINOR_VERSION
    assert _started(saved["data"]) == empty_data()
    assert not any(empty_data().values())


async def test_first_run_in_the_homes_language(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    hass.config.language = "sv-FI"
    entry = await _setup(hass)
    places = entry.runtime_data.store.data["settings"]["locations"]
    assert [p["name"] for p in places] == ["Hylla", "Kylskåp", "Frys"]


async def test_data_survives_a_reload(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    """Also a change still waiting for its delayed save."""
    entry = await _setup(hass)
    store = entry.runtime_data.store
    store.data["items"]["i1"] = dict(RYE)
    store.async_changed()

    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.runtime_data.store is not store
    assert entry.runtime_data.store.data["items"] == {"i1": RYE}


async def test_changes_are_saved(
    hass: HomeAssistant, hass_storage: dict[str, Any], freezer
) -> None:
    entry = await _setup(hass)
    store = entry.runtime_data.store
    store.data["items"]["i1"] = dict(RYE)
    store.async_changed()
    freezer.tick(5)
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert hass_storage[STORAGE_KEY]["data"]["items"]["i1"]["label"] == "Rye"


async def test_migrates_an_older_store(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    hass_storage[STORAGE_KEY] = {
        "version": 1,
        "minor_version": 1,
        "key": STORAGE_KEY,
        "data": {
            "items": {"i1": {k: v for k, v in RYE.items() if k not in ("glass", "glass_text", "not_first", "off_menu", "unmixed", "ways", "homemade", *NEW_IN_6)}},
            "ingredients": {"g1": {"id": "g1", "name": "My gin", "kind": "spirit", "parent_id": "gin"}},
        },
    }
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    expected = {
        **empty_data(),
        "items": {"i1": RYE},
        "ingredients": {
            "g1": {"id": "g1", "name": "My gin", "kind": "spirit", "parent_id": "gin", "glass": None, "density": None, **NEW_IN_7, "photo_ids": [], "serve_c": None, "homemade": None}
        },
    }
    assert _started(entry.runtime_data.store.data) == expected
    # The migrated shape is written back at the new version.
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION
    assert _started(hass_storage[STORAGE_KEY]["data"]) == expected


async def test_a_store_from_phase_2_gets_the_want_to_make_list(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    old = {name: records for name, records in empty_data().items() if name != "wants"}
    hass_storage[STORAGE_KEY] = {"version": 1, "minor_version": 3, "key": STORAGE_KEY, "data": {**old, "items": {"i1": RYE}}}
    store = (await _setup(hass)).runtime_data.store
    assert (store.data["wants"], store.data["items"]) == ({}, {"i1": RYE})
    assert set(store.matches["drinks"]) == set(catalog.DRINKS)


async def test_a_drink_from_before_occasions_gets_none(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    old = {"id": "d1", "name": "Mine", "aliases": [], "families": ["sour"], "riff_of": None}
    marked = {**old, "id": "d2", "occasions": ["welcome"]}
    hass_storage[STORAGE_KEY] = {
        "version": 1,
        "minor_version": 4,
        "key": STORAGE_KEY,
        "data": {**empty_data(), "drinks": {"d1": old, "d2": marked}},
    }
    store = (await _setup(hass)).runtime_data.store
    new = {"photo_ids": [], "off_menu": False, "origins": []}  # come with versions 6, 8 and 19
    assert store.data["drinks"] == {"d1": {**old, "occasions": [], **new}, "d2": {**marked, **new}}
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION


async def test_a_store_with_occasions_but_no_log_gets_the_rest(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """Version 5 had the occasions and not yet the log, amounts and photos."""
    old = {"id": "d1", "name": "Mine", "aliases": [], "families": [], "occasions": ["welcome"], "riff_of": None}
    item = {key: value for key, value in RYE.items() if key not in (*NEW_IN_6, "not_first", "off_menu", "homemade")}
    data = {key: value for key, value in empty_data().items() if key not in ("pours", "photos", "bottles", "favourites")}
    hass_storage[STORAGE_KEY] = {
        "version": 1,
        "minor_version": 5,
        "key": STORAGE_KEY,
        "data": {**data, "drinks": {"d1": old}, "items": {"i1": item}},
    }
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    new = entry.runtime_data.store.data
    assert new["drinks"]["d1"] == {**old, "photo_ids": [], "off_menu": False, "origins": []}
    assert new["items"]["i1"] == {**item, **dict.fromkeys(NEW_IN_6), "photo_ids": [], "not_first": False, "off_menu": False, "homemade": False}
    assert (new["pours"], new["photos"], new["bottles"], new["favourites"]) == ({}, {}, {}, {})


async def test_nothing_is_lost_from_a_store_of_phase_3(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """A home written by the Phase 3 code itself: three bars, one put away, shared items, own
    ingredients and drinks, a changed and a hidden drink, and the Want to make list."""
    text = (Path(__file__).parent / "fixtures" / "store_phase_3.json").read_text(encoding="utf-8")
    old = json.loads(text)["data"]
    hass_storage[STORAGE_KEY] = json.loads(text)
    old = _with_16(old)
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    new = entry.runtime_data.store.data

    assert {name: len(old[name]) for name in ("bars", "items", "drinks", "versions", "wants")} == {
        "bars": 3, "items": 9, "drinks": 1, "versions": 2, "wants": 3
    }
    assert len(old["drink_overrides"]) == 2 and len(old["ingredients"]) == len(old["ingredient_overrides"]) == 1
    for name, records in old.items():
        if name == "settings":
            assert new[name] == records
            continue
        # Every record is there, in the same order, and says everything it said.
        assert list(new[name]) == list(records), name
        for record_id, record in records.items():
            assert {key: new[name][record_id][key] for key in record} == record
    # What is new says nothing yet, so everything counts as it did.
    for item in new["items"].values():
        assert {key: item[key] for key in NEW_IN_6} == {**dict.fromkeys(NEW_IN_6), "photo_ids": []}
    assert (new["pours"], new["photos"], new["bottles"], new["favourites"]) == ({}, {}, {}, {})
    ready = {one for one, at in entry.runtime_data.store.matches["drinks"].items() if at["state"] == "ready"}
    assert {"negroni", next(iter(old["drinks"]))} - ready == {next(iter(old["drinks"]))}  # no soda
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION
    assert hass_storage[STORAGE_KEY]["data"] == new


async def test_units_follow_home_assistant_until_chosen(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    store = (await _setup(hass)).runtime_data.store
    assert store.settings["units"] == "ml"
    hass.config.units = US_CUSTOMARY_SYSTEM
    assert store.settings["units"] == "oz"
    assert store.settings["weights"] == "oz"
    assert "units" not in store.data["settings"]
    store.data["settings"]["units"] = "cl"
    assert store.settings["units"] == "cl"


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


async def test_nothing_is_lost_from_a_store_of_phase_5(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """A home written by the Phase 5 code itself: bars, own ingredients, overrides, amounts, a log with
    ratings, photos, favourites and who may only look."""
    text = (Path(__file__).parent / "fixtures" / "store_phase_5.json").read_text(encoding="utf-8")
    old = json.loads(text)["data"]
    assert json.loads(text)["minor_version"] == 6
    assert {name: len(records) for name, records in old.items()} == {
        "bars": 3, "ingredients": 2, "ingredient_overrides": 3, "items": 11, "drinks": 1, "drink_overrides": 2,
        "versions": 3, "pours": 4, "menus": 0, "wants": 3, "photos": 2, "bottles": 1, "favourites": 2, "settings": 7,
    }
    hass_storage[STORAGE_KEY] = json.loads(text)
    old = _with_16(old)
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    new = entry.runtime_data.store.data
    added = {
        **{"items": {"not_first": False, "off_menu": False}, "drinks": {"off_menu": False, "origins": []}, "pours": {"evening_id": None, "batch_id": None, "batch_at": None}},
        **{"ingredients": {**NEW_IN_7, "photo_ids": []}, "versions": {"photo_ids": []}},
    }
    # The photos stay on what they were of: nothing goes over to a version.
    assert set(new) == {*old, "version_overrides", "evenings", "guest_pages", "blind_tests", "tag_links", "batches", "collections", "plans", "list_entries"} and new["version_overrides"] == {}
    for name, records in old.items():
        assert list(new[name]) == list(records), name
        if name in added:
            assert new[name] == {one: {**record, **added[name]} for one, record in records.items()}
        else:
            assert new[name] == records, name
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION
    assert hass_storage[STORAGE_KEY]["data"] == new
    # A pepper vodka goes on counting as vodka until somebody turns the switch on.
    states = {one["how"] for at in entry.runtime_data.store.matches["bars"].values() for v in at["versions"].values() for one in v["lines"] if one}
    assert "swap" not in states


async def test_nothing_is_lost_from_a_store_of_phase_6(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    """A home written by the Phase 6 code itself: photos of versions, swaps, days, a flavoured ingredient,
    something dismissed from Use these first, and a log."""
    text = (Path(__file__).parent / "fixtures" / "store_phase_6.json").read_text(encoding="utf-8")
    old = json.loads(text)["data"]
    assert json.loads(text)["minor_version"] == 7
    assert {name: len(records) for name, records in old.items()} == {
        "bars": 3, "ingredients": 3, "ingredient_overrides": 4, "items": 12, "drinks": 1, "drink_overrides": 2,
        "versions": 4, "version_overrides": 1, "pours": 6, "menus": 0, "wants": 3, "photos": 4, "bottles": 1,
        "favourites": 2, "settings": 7,
    }
    hass_storage[STORAGE_KEY] = json.loads(text)
    old = _with_16(old)
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    new = entry.runtime_data.store.data
    added = {"items": {"off_menu": False}, "drinks": {"off_menu": False, "origins": []}, "pours": {"evening_id": None, "batch_id": None, "batch_at": None}, "ingredients": {"photo_ids": []}}
    assert set(new) == {*old, "evenings", "guest_pages", "blind_tests", "tag_links", "batches", "collections", "plans", "list_entries"}
    assert (new["menus"], new["evenings"], new["guest_pages"], new["blind_tests"]) == ({}, {}, {}, {})
    for name, records in old.items():
        assert list(new[name]) == list(records), name
        extra = added.get(name)
        assert new[name] == ({one: {**record, **extra} for one, record in records.items()} if extra else records), name
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION
    assert hass_storage[STORAGE_KEY]["data"] == new


async def test_nothing_is_lost_from_a_store_of_phase_7(hass: HomeAssistant, hass_storage: dict[str, Any], freezer) -> None:
    """A home written by the Phase 7 code itself, with menus, evenings and a guest page that is on: the page
    goes on, with nothing new switched on."""
    freezer.move_to("2026-12-30T12:30:00+00:00")
    text = (Path(__file__).parent / "fixtures" / "store_phase_7.json").read_text(encoding="utf-8")
    old = json.loads(text)["data"]
    assert json.loads(text)["minor_version"] == 8
    assert {name: len(old[name]) for name in ("items", "versions", "pours", "menus", "evenings", "wants", "photos")} == {
        "items": 12, "versions": 4, "pours": 7, "menus": 2, "evenings": 2, "wants": 3, "photos": 4,
    }  # fmt: skip
    hass_storage[STORAGE_KEY] = json.loads(text)
    old = _with_16(old)
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    new = entry.runtime_data.store.data
    was = old.pop("guest_page")
    assert set(new) == {*old, "guest_pages", "blind_tests", "tag_links", "batches", "collections", "plans", "list_entries"} and new["blind_tests"] == new["tag_links"] == {}
    for name, records in old.items():
        # The menus belong to no bar until somebody says which.
        more = {"menus": {"bar_id": None}, "drinks": {"origins": []}, "evenings": {"serves": []}, "pours": {"batch_id": None, "batch_at": None}, "ingredients": {"photo_ids": []}}.get(name, {})
        assert new[name] == ({one: {**record, **more} for one, record in records.items()} if more else records), name
    options = {**was["options"], "orders": False, "blind": False, "vitola": False}
    assert new["guest_pages"] == {was["options"]["bar_id"]: {**was, "options": options}}
    assert hass.data[guest.KEY].links_at(was["options"]["bar_id"])["link"].endswith(f"/guest/{was['code']}")
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION
    assert hass_storage[STORAGE_KEY]["data"] == new


async def test_a_store_of_phase_8_gets_links_to_tags(hass: HomeAssistant, hass_storage: dict[str, Any], freezer) -> None:
    """Version 9 had everything but them. Nothing else in it changes."""
    freezer.move_to("2026-12-30T12:30:00+00:00")
    text = (Path(__file__).parent / "fixtures" / "store_phase_7.json").read_text(encoding="utf-8")
    old = {**upgrade(json.loads(text)["data"], 8), "guest_pages": {}}
    del old["tag_links"]
    of_9 = {**{name: records for name, records in old.items() if name != "guest_pages"}, "guest_page": None}
    hass_storage[STORAGE_KEY] = {"version": 1, "minor_version": 9, "key": STORAGE_KEY, "data": json.loads(json.dumps(of_9))}
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    assert entry.runtime_data.store.data == {**old, "tag_links": {}}
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION
    assert hass_storage[STORAGE_KEY]["data"] == {**old, "tag_links": {}}


def _phase_9() -> dict[str, Any]:
    """Written by the code of version 10 itself, with one guest page that is on, two menus, and three blind
    tests: one long over, one revealed while the page was on, and one that isn't over."""
    whole = json.loads((Path(__file__).parent / "fixtures" / "store_phase_9.json").read_text(encoding="utf-8"))
    assert whole["minor_version"] == 10 and whole["data"]["guest_page"] and len(whole["data"]["menus"]) == 2
    return whole


async def test_a_guest_page_that_is_on_goes_on_at_its_bar(
    hass: HomeAssistant, hass_storage: dict[str, Any], hass_client_no_auth, freezer
) -> None:
    """The link that was scanned or printed before the update still opens it, and nothing else is lost."""
    freezer.move_to("2026-12-30T12:30:00+00:00")
    hass_storage[STORAGE_KEY] = _phase_9()
    old = _with_16(_phase_9()["data"])
    page, tests = old.pop("guest_page"), old.pop("blind_tests")
    bar_id = page["options"]["bar_id"]
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    new = entry.runtime_data.store.data
    assert set(new) == {*old, "guest_pages", "blind_tests", "batches", "collections", "plans", "list_entries"}
    for name, records in old.items():
        more = {"menus": {"bar_id": None}, "drinks": {"origins": []}, "evenings": {"serves": []}, "pours": {"batch_id": None, "batch_at": None}, "ingredients": {"photo_ids": []}}.get(name, {})
        assert new[name] == ({one: {**record, **more} for one, record in records.items()} if more else records), name
    assert new["guest_pages"] == {bar_id: page}
    # The page goes on showing what it showed: the test that was revealed on it, or the one to come.
    bars = {"Long ago": None, "On the page": bar_id, "Not over": bar_id}
    assert new["blind_tests"] == {one: {**test, "bar_id": bars[test["name"]]} for one, test in tests.items()}
    client = await hass_client_no_auth()
    response = await client.get(f"/api/{DOMAIN}/guest/{page['code']}/data")
    assert response.status == 200
    seen = await response.json()
    assert seen["title"] == old["menus"][page["options"]["menu_id"]]["name"] and seen["ordering"]
    assert seen["blind"]["name"] == "Not over"
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION
    assert hass_storage[STORAGE_KEY]["data"] == new
    # And it ends when it would have.
    freezer.move_to("2026-12-30T23:00:01+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert (await client.get(f"/api/{DOMAIN}/guest/{page['code']}/data")).status == 404
    assert new["guest_pages"] == {}


def test_a_page_at_a_bar_that_is_not_in_use_ends_with_the_update() -> None:
    """It was empty already, and now a page can't be on there. Nor is one kept that can't be read."""
    away = next(one for one, bar in _phase_9()["data"]["bars"].items() if bar["away"])
    first = next(one for one, bar in _phase_9()["data"]["bars"].items() if not bar["away"])
    for change in (
        lambda page: page["options"].update(bar_id=away),
        lambda page: page["options"].update(bar_id="gone"),
        lambda page: page.update(options=None),
    ):
        data = _phase_9()["data"]
        change(data["guest_page"])
        new = upgrade(data, 10)
        assert new["guest_pages"] == {} and "guest_page" not in new
        # A test that isn't over needs a bar to be on a page at all: the first.
        assert [one["bar_id"] for one in new["blind_tests"].values()] == [None, None, first]
    data = {**_phase_9()["data"], "guest_page": None}
    assert upgrade(data, 10)["guest_pages"] == {}


@pytest.mark.parametrize("minor_version", [10, 11])
async def test_own_ingredients_get_photos(hass: HomeAssistant, hass_storage: dict[str, Any], minor_version: int, freezer) -> None:
    """Version 12 (SPEC §4c). Nothing else changes, whichever of the two versions before it the store has."""
    freezer.move_to("2026-12-30T12:30:00+00:00")
    text = (Path(__file__).parent / "fixtures" / "store_phase_7.json").read_text(encoding="utf-8")
    old = {**upgrade(json.loads(text)["data"], 8), "guest_pages": {}}
    for one in old["ingredients"].values():
        del one["photo_ids"]
    data = json.loads(json.dumps(old))
    hass_storage[STORAGE_KEY] = {"version": 1, "minor_version": minor_version, "key": STORAGE_KEY, "data": data}
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    ingredients = {one: {**record, "photo_ids": []} for one, record in old["ingredients"].items()}
    assert ingredients and entry.runtime_data.store.data == {**old, "ingredients": ingredients}
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION >= 12


async def test_a_store_of_version_12_gets_collections(hass: HomeAssistant, hass_storage: dict[str, Any], freezer) -> None:
    """Version 13 (SPEC §4, Collection). Nothing else in it changes."""
    freezer.move_to("2026-12-30T12:30:00+00:00")
    old = {**upgrade(_phase_9()["data"], 10), "guest_pages": {}}
    del old["collections"]
    data = json.loads(json.dumps(old))
    hass_storage[STORAGE_KEY] = {"version": 1, "minor_version": 12, "key": STORAGE_KEY, "data": data}
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    assert old["menus"] and entry.runtime_data.store.data == {**old, "collections": {}}
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION >= 13
    assert hass_storage[STORAGE_KEY]["data"] == {**old, "collections": {}}


@pytest.mark.parametrize("minor_version", [14, 15, 16])
async def test_an_older_store_gets_the_entries_on_the_to_do_list(
    hass: HomeAssistant, hass_storage: dict[str, Any], minor_version: int, freezer
) -> None:
    """Version 17 (SPEC §8a), from whichever version before it. Nothing else in the store changes, also not
    what a version between them brought."""
    freezer.move_to("2026-12-30T12:30:00+00:00")
    old = {**upgrade(_phase_9()["data"], 10), "guest_pages": {}, "from_a_version_between": {"x": {"id": "x"}}}
    del old["list_entries"]
    data = json.loads(json.dumps(old))
    hass_storage[STORAGE_KEY] = {"version": 1, "minor_version": minor_version, "key": STORAGE_KEY, "data": data}
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    assert old["items"] and entry.runtime_data.store.data == {**old, "list_entries": {}}
    assert hass_storage[STORAGE_KEY]["minor_version"] == STORAGE_MINOR_VERSION >= 17
    assert hass_storage[STORAGE_KEY]["data"] == {**old, "list_entries": {}}


async def test_a_part_that_was_merged_after_a_higher_version(hass: HomeAssistant, hass_storage: dict[str, Any]) -> None:
    """The steps don't run for a store that has the present version already, so the part is added at the start."""
    old = {**empty_data(), "items": {"i1": RYE}}
    del old["collections"]
    hass_storage[STORAGE_KEY] = {"version": 1, "minor_version": STORAGE_MINOR_VERSION, "key": STORAGE_KEY, "data": old}
    store = (await _setup(hass)).runtime_data.store
    assert (store.data["collections"], store.data["items"]) == ({}, {"i1": RYE})


async def test_a_new_day_is_told_without_a_change(hass: HomeAssistant, hass_storage: dict[str, Any], freezer) -> None:
    await hass.config.async_set_time_zone("Europe/Stockholm")
    freezer.move_to("2026-06-14T21:59:00+00:00")  # one minute to midnight there
    entry = await _setup(hass)
    store = entry.runtime_data.store
    item = {**RYE, "ingredient_id": "lager", "best_before": "2026-06-14", "created_at": "2026-06-01T00:00:00+00:00"}
    store.data["items"]["i1"] = item
    store.async_changed()
    await hass.async_block_till_done()
    assert store.fresh["i1"]["state"] == "close" and hass.states.get("sensor.swizzle_past_best").state == "0"
    freezer.move_to("2026-06-14T22:00:01+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    past = hass.states.get("sensor.swizzle_past_best")
    assert (past.state, past.attributes["items"]) == ("1", [{"name": "Rye", "bar": None, "item_id": past.attributes["items"][0]["item_id"], "until": "2026-06-14"}])
