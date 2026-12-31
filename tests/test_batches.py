"""Batches (SPEC §7d): made once from the bottles, poured from until they are empty, and put back when undone."""

from __future__ import annotations

from copy import deepcopy
from datetime import UTC, date, datetime
import json
from pathlib import Path
from typing import Any

import pytest

from custom_components.swizzle import (
    bars,
    batches,
    can_make,
    catalog,
    filed,
    incoming,
    matching,
    menus,
    outgoing,
    pours,
    recipes,
    stats,
)
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data, upgrade

U = "u1"
TODAY = date(2026, 12, 31)
type Send = Any


@pytest.fixture
def data() -> dict[str, Any]:
    data = empty_data()
    bars.ensure_start(data, "en")
    return data


@pytest.fixture
def home(data) -> str:
    return next(iter(data["bars"]))


def _refused(key: str):
    return pytest.raises(SwizzleError, check=lambda err: err.key == key)


def _now() -> datetime:
    return datetime.now(UTC)


def _add(data, bar_id, ingredient_id, left=None, **values) -> dict[str, Any]:
    if left is not None:
        values = {"size_ml": 700, "remaining_ml": left, **values}
    return bars.add_item(data, {"bar_id": bar_id, "ingredient_id": ingredient_id, **values}, U)


@pytest.fixture
def bottles(data, home) -> list[dict[str, Any]]:
    return [_add(data, home, "gin", 700), _add(data, home, "campari", 700), _add(data, home, "sweet_vermouth", 500)]


def _make(data, bar_id, version_id="negroni.classic", drinks=7, served="ice", water=0.05, by_hand=(), **more) -> dict[str, Any]:
    return batches.make(data, version_id, bar_id, drinks, served, water, list(by_hand), U, _now(), **more)


def _pour(data, bar_id, batch, servings=1) -> dict[str, Any]:
    return pours.log(data, {"bar_id": bar_id, "batch_id": batch["id"], "servings": servings}, U, _now())


def _left(items) -> list[float]:
    return [item["remaining_ml"] for item in items]


def test_a_bottle_of_negroni_until_it_is_empty(data, home, bottles) -> None:
    orange = _add(data, home, "orange", status="have", count=3)
    batch = _make(data, home, size_ml=700)
    # Seven drinks of 30 ml each, once, and nothing in the log.
    assert _left(bottles) == [490, 490, 290] and data["pours"] == {}
    assert (batch["drinks"], batch["left"], batch["ml"], batch["put"]) == (7, 7, 94.5, [0, 1, 2])
    poured = [_pour(data, home, batch) for _ in range(7)]
    assert batch["left"] == 0 and _left(bottles) == [490, 490, 290]
    assert {used["item_id"] for used in poured[0]["items_used"]} == {orange["id"]}
    assert {(one["version_id"], one["drink_id"], one["changes"], one["batch_id"]) for one in poured} == {
        ("negroni.classic", "negroni", None, batch["id"])
    }
    with _refused("batch_too_few"):
        _pour(data, home, batch)
    assert len(data["pours"]) == 7
    pours.delete(data, poured[-1]["id"])
    assert batch["left"] == 1 and len(data["pours"]) == 6 and _left(bottles) == [490, 490, 290]
    _pour(data, home, batch)
    assert batch["left"] == 0


def test_what_waits_is_taken_when_it_is_served(data, home) -> None:
    bourbon, lemon, syrup = _add(data, home, "bourbon", 700), _add(data, home, "lemon_juice", 200), _add(data, home, "simple_syrup", 300)
    batch = _make(data, home, "whiskey_sour.classic", drinks=4, served="usual", water=0)
    lines = {line["ingredient_id"]: line["amount"] for line in batch["lines"]}
    assert _left([bourbon, lemon, syrup]) == [700 - 4 * lines["bourbon"], 200, 300 - 4 * lines["simple_syrup"]]
    pour = _pour(data, home, batch, 2)
    assert _left([bourbon, lemon]) == [700 - 4 * lines["bourbon"], 200 - 2 * lines["lemon_juice"]] and batch["left"] == 2
    pours.save(data, pour["id"], {"servings": 3, "changes": None, "version_id": "negroni.classic"}, _now())
    assert batch["left"] == 1 and lemon["remaining_ml"] == 200 - 3 * lines["lemon_juice"] and pour["drink_id"] == "whiskey_sour"
    with _refused("batch_too_few"):
        pours.save(data, pour["id"], {"servings": 5}, _now())
    assert batch["left"] == 1 and pour["servings"] == 3
    pours.delete(data, pour["id"])
    assert (batch["left"], lemon["remaining_ml"], bourbon["remaining_ml"]) == (4, 200, 700 - 4 * lines["bourbon"])


def test_juice_put_in_by_hand_is_taken_once(data, home) -> None:
    lemon = _add(data, home, "lemon_juice", 700)
    _add(data, home, "bourbon", 700)
    at = [line["ingredient_id"] for line in catalog.VERSIONS["whiskey_sour.classic"]["lines"]].index("lemon_juice")
    batch = _make(data, home, "whiskey_sour.classic", drinks=4, by_hand=[at])
    rest = lemon["remaining_ml"]
    assert rest < 700
    _pour(data, home, batch)
    assert lemon["remaining_ml"] == rest
    today = date.fromisoformat(batch["made_on"])
    assert matching.matches(data, today)["batches"][batch["id"]] == {"until": today.isoformat(), "state": "close"}
    with _refused("not_found"):  # an egg white can't go in
        _make(data, home, "whiskey_sour.classic", by_hand=[3])


def test_a_batch_that_was_not_made_after_all(data, home, bottles) -> None:
    batch = _make(data, home)
    batches.undo(data, batch["id"])
    assert _left(bottles) == [700, 700, 500] and data["batches"] == {}
    batch = _make(data, home)
    _pour(data, home, batch)
    with _refused("batch_poured"):
        batches.undo(data, batch["id"])


def test_thrown_away_gives_nothing_back(data, home, bottles) -> None:
    soda = _add(data, home, "soda_water", 700)
    batch = _make(data, home, "americano.classic", drinks=5)
    pour = _pour(data, home, batch)
    left = [*_left(bottles), soda["remaining_ml"]]
    batches.delete(data, batch["id"])
    assert [*_left(bottles), soda["remaining_ml"]] == left and pour["batch_id"] is None
    # What was in the bottle is never taken from the spirits afterwards.
    pours.save(data, pour["id"], {"servings": 2}, _now())
    assert _left(bottles) == left[:3] and soda["remaining_ml"] < left[3]
    pours.delete(data, pour["id"])
    assert _left(bottles) == left[:3] and soda["remaining_ml"] == 700


def test_the_number_is_corrected(data, home, bottles) -> None:
    batch = _make(data, home)
    pour = _pour(data, home, batch)
    batches.save(data, batch["id"], {"left": 3})
    # Whoever counted has seen what was poured before.
    pours.delete(data, pour["id"])
    assert batch["left"] == 3
    again = _pour(data, home, batch)
    pours.delete(data, again["id"])
    assert batch["left"] == 3
    with _refused("batch_too_few"):
        batches.save(data, batch["id"], {"left": 8})
    with _refused("not_found"):
        batches.save(data, batch["id"], {"location": "gone"})


def test_its_version_is_changed_or_deleted(data, home, bottles) -> None:
    mine = recipes.add_version(
        data,
        "negroni",
        {"name": "Ours", "glass": "rocks", "method": "stir", "lines": [{"ingredient_id": one, "amount": 30} for one in ("gin", "campari")]},
        U,
    )
    batch = _make(data, home, mine["id"], drinks=4)
    recipes.save_version(data, mine["id"], {"lines": [{"ingredient_id": one, "amount": 60} for one in ("gin", "campari")]})
    pour = _pour(data, home, batch)
    assert [line["amount"] for line in pour["changes"]["lines"]] == [30, 30]
    recipes.delete_version(data, mine["id"])
    assert (batch["version_id"], batch["gone"]) == (None, {"version": "Ours"})
    pour = _pour(data, home, batch)
    assert (pour["version_id"], pour["drink_id"], pour["gone"]["version"], len(pour["changes"]["lines"])) == (None, "negroni", "Ours", 2)
    assert _left(bottles) == [580, 580, 500]


def test_what_is_in_a_bottle_stays_known(data, home) -> None:
    own = bars.save_ingredient(data, {"name": "House bitter", "kind": "liqueur", "abv": 25}, None, U)
    drink = recipes.add_drink(data, {"name": "House drink"}, {"name": "First", "glass": "rocks", "lines": [{"ingredient_id": one, "amount": 30} for one in ("gin", own["id"])]}, U)
    batch = _make(data, home, recipes.versions_of(data, drink["id"])[0]["id"], drinks=2)
    recipes.delete_drink(data, drink["id"])
    assert (batch["drink_id"], batch["gone"]) == (None, {"version": "First", "drink": "House drink"})
    with _refused("ingredient_in_use"):
        bars.delete_ingredient(data, own["id"])
    patio = bars.save_bar(data, {"name": "Patio"}, None, U)["id"]
    with _refused("bar_has_items"):
        bars.delete_bar(data, home)
    batches.save(data, batch["id"], {"bar_id": patio})
    bars.delete_bar(data, home)


def test_the_place_and_the_items_it_speaks_of_go(data, home, bottles) -> None:
    place = data["settings"]["locations"][2]["id"]
    batch = _make(data, home, location=place)
    bars.save_locations(data, data["settings"]["locations"][:2])
    assert batch["location"] is None
    bars.delete_item(data, bottles[0]["id"])
    assert {one["item_id"] for one in batch["items_used"]} == {one["id"] for one in bottles[1:]}


def test_whether_it_can_be_served(data, home) -> None:
    def state(batch) -> str:
        return matching.matches(data, TODAY)["bars"][home]["batches"][batch["id"]]["state"]

    negroni = _make(data, home)
    assert state(negroni) == "ready"  # only the garnish waits, and that can be left out
    americano = _make(data, home, "americano.classic")
    assert state(americano) == "short"
    _add(data, home, "soda_water")
    assert state(americano) == "ready"
    batches.save(data, americano["id"], {"left": 0})
    assert americano["id"] not in matching.matches(data, TODAY)["bars"][home]["batches"]
    # It is no ingredient: nothing else can be made from it.
    assert matching.matches(data, TODAY)["drinks"]["negroni"]["state"] == "short"


def test_a_drink_is_there_while_there_is_some_in_the_bottle(data, home) -> None:
    """For guests, the sensor, the actions and Assist, at the bar where it stands (SPEC §7d)."""
    cellar = bars.save_bar(data, {"name": "Cellar"}, None, U)["id"]
    menu = menus.save(data, {"name": "M", "entries": [{"version_id": "negroni.classic"}]}, None, U)["id"]
    batch = _make(data, home)

    def there() -> tuple[Any, ...]:
        found = matching.matches(data, TODAY)
        on_menu = [menus.shown(data, found, bar, menu)[0] for bar in (home, cellar)]
        live = [[one["batch_id"] for one in menus.shown(data, found, bar, None) if one["version_id"]] for bar in (home, cellar)]
        return [one["bar_id"] for one in can_make.places(found, "negroni")], [one["can"] for one in on_menu], live

    assert there() == ([home], [True, False], [[batch["id"]], []])
    batches.save(data, batch["id"], {"bar_id": None})  # shared
    assert there() == ([home, cellar], [True, True], [[batch["id"]]] * 2)
    batches.save(data, batch["id"], {"left": 0})
    assert there() == ([], [False, False], [[], []])
    # What is added when it is served isn't there.
    _make(data, home, "americano.classic")
    assert can_make.places(matching.matches(data, TODAY), "americano") == []


def test_the_oldest_bottle_first_and_none_of_a_version_that_is_gone(data, home) -> None:
    lines = [{"ingredient_id": one, "amount": 30} for one in ("gin", "campari")]
    version = recipes.add_version(data, "negroni", {"name": "Mine", "glass": "rocks", "method": "stir", "lines": lines}, U)
    mine, old, new = _make(data, home, version["id"]), _make(data, home), _make(data, home)
    old["made_on"], new["made_on"], mine["made_on"] = "2026-12-01", "2026-12-20", "2026-11-01"
    bottled = lambda: [one["batch_id"] for one in matching.matches(data, TODAY)["bars"][home]["bottled"]]  # noqa: E731
    assert bottled() == [mine["id"], old["id"], new["id"]]
    assert matching.bottle(matching.matches(data, TODAY), home, version_id="negroni.classic")["batch_id"] == old["id"]
    recipes.delete_version(data, version["id"])
    assert bottled() == [old["id"], new["id"]]


def test_stats_count_the_pours_and_not_the_batch(data, home, bottles) -> None:
    before = deepcopy(stats.stats(data, "all", U, _now()))
    batch = _make(data, home)
    assert stats.stats(data, "all", U, _now()) == before
    _pour(data, home, batch, 2)
    assert stats.stats(data, "all", U, _now()) != before


# --- The store and the file -----------------------------------------------------------


@pytest.mark.parametrize("minor_version", [12, 13])
def test_the_store_from_either_version_before(minor_version: int) -> None:
    old = json.loads((Path(__file__).parent / "fixtures" / "store_phase_5.json").read_text(encoding="utf-8"))
    whole = upgrade(old["data"], old["minor_version"])
    was = deepcopy(whole)
    del was["batches"]
    for pour in was["pours"].values():
        del pour["batch_id"], pour["batch_at"]
    if minor_version == 13:
        was["collections"] = {"c1": {"id": "c1"}}  # what that version adds is left alone
    more = {"collections": {"c1": {"id": "c1"}}} if minor_version == 13 else {}
    assert whole["pours"] and upgrade(was, minor_version) == {**whole, **more}


def test_a_backup_has_the_batches(data, home, bottles) -> None:
    batch = _make(data, home, size_ml=700, location=data["settings"]["locations"][2]["id"])
    _pour(data, home, batch)
    thrown = _make(data, home, "americano.classic", drinks=2)
    _pour(data, home, thrown)
    batches.delete(data, thrown["id"])
    doc = json.loads(json.dumps(outgoing.backup({**data, "settings": {**data["settings"]}}, {}, "0.5.0", _now())))
    given, _ = filed.backup(doc)
    assert given["batches"] == data["batches"] and given["pours"] == data["pours"]
    fresh = empty_data()
    bars.ensure_start(fresh, "en")
    new, report, _ = incoming.merge(fresh, given, language="en")
    assert report["new"]["batches"] == {"count": 1, "names": ["Negroni"]} and new["pours"] == data["pours"]
    # The Freezer here is the same place as the Freezer there.
    here = {**data, "batches": {}, "pours": {}}
    assert incoming.merge(here, given, language="en")[0]["batches"] == data["batches"]
    for wrong in ({"left": 9}, {"put": [7]}, {"put": []}, {"version_id": "gone"}, {"water": 0.5}, {"served": "hot"}, {"bar_id": "gone"}):
        bad = deepcopy(doc)
        bad["data"]["batches"][batch["id"]].update(wrong)
        with _refused("import_damaged"):
            filed.backup(bad)


# --- The commands -------------------------------------------------------------------------


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


async def test_who_may_do_what(hass, hass_ws_client, hass_admin_user, store) -> None:
    def sender(client) -> Send:
        async def send(command: str, **values: Any) -> dict[str, Any]:
            await client.send_json_auto_id({"type": f"swizzle/{command}", **values})
            return await client.receive_json()

        return send

    user = await hass.auth.async_create_user("Guest")
    refresh = await hass.auth.async_create_refresh_token(user, "https://example.com/app")
    admin = sender(await hass_ws_client(hass))
    guest = sender(await hass_ws_client(hass, hass.auth.async_create_access_token(refresh)))
    store.data["settings"]["read_only_users"] = [user.id]
    home = next(iter(store.data["bars"]))
    _add(store.data, home, "gin", 700)
    how = {"version_id": "negroni.classic", "bar_id": home, "drinks": 2, "served": "straight", "water": 0.1, "size_ml": None}
    refused = await guest("batch/make", **how)
    assert refused["error"]["translation_key"] == "read_only" and store.data["batches"] == {}
    made = (await admin("batch/make", **how))["result"]
    assert (made["left"], made["ml"]) == (2, 99)
    seen = (await guest("data"))["result"]
    assert [one["id"] for one in seen["batches"]] == [made["id"]] and seen["matches"]["bars"][home]["batches"]
    pour = (await guest("pour/log", bar_id=home, batch_id=made["id"], rating=4))["result"]
    assert (pour["made_by"], store.data["batches"][made["id"]]["left"]) == (user.id, 1)
    for command, more in (("save", {"left": 2}), ("undo", {}), ("delete", {})):
        assert (await guest(f"batch/{command}", batch_id=made["id"], **more))["error"]["translation_key"] == "read_only"
    assert (await guest("pour/delete", pour_id=pour["id"]))["success"] and store.data["batches"][made["id"]]["left"] == 2
    for wrong in ({"drinks": 0}, {"water": 0.41}, {"served": "hot"}, {"by_hand": [1, 1]}):
        assert (await admin("batch/make", **{**how, **wrong}))["error"]["code"] == "invalid_format"
    assert (await admin("batch/make", **{**how, "version_id": "gin_and_tonic.classic"}))["error"]["translation_key"] == "batch_nothing"
    assert (await admin("batch/save", batch_id=made["id"], left=1))["result"]["left"] == 1
    assert (await admin("batch/delete", batch_id=made["id"]))["success"] and store.data["batches"] == {}
    log = {"version_id": "negroni.classic", "batch_id": "gone"}
    assert (await admin("pour/log", bar_id=home, **log))["error"]["translation_key"] == "not_found"


def test_a_jug_of_bloody_mary_is_for_the_same_day(data, home) -> None:
    """The juice, the salt and the pepper are in it, and nothing in it is asked for again."""
    items = [_add(data, home, "vodka", 700), _add(data, home, "tomato_juice", 1000, size_ml=1000)]
    mary = "bloody_mary.classic"
    with _refused("batch_nothing"):  # everything was taken out again
        _make(data, home, "virgin_mary.classic")
    batch = _make(data, home, mary, 5, water=0.1, by_hand=range(1, 7))
    assert _left(items) == [700 - 5 * 45, 1000 - 5 * 90]
    assert (batch["put"], batch["ml"]) == (list(range(7)), 169.4)
    _pour(data, home, batch, 2)
    assert batch["left"] == 3 and _left(items) == [475, 550]
