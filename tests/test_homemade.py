"""Syrups and infusions made at home (SPEC §6d): the recipes, a bottle made today, and how long it keeps."""

from __future__ import annotations

from copy import deepcopy
from datetime import UTC, date, datetime, timedelta
import json
from typing import Any

import pytest

from custom_components.swizzle import amounts, bars, catalog, filed, fresh, homemade, incoming, matching, outgoing, records
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data, upgrade

U = "u1"
NOW = datetime.now(UTC).replace(hour=23, minute=59)  # after whatever was said about the bottles today
TODAY = NOW.date()
BUILT_IN = {one["id"]: one["homemade"] for one in catalog.INGREDIENTS.values() if "homemade" in one}
CHILI = {"lines": [{"ingredient_id": "blanco_tequila", "amount": 500, "unit": "ml"}, {"ingredient_id": "chili", "amount": 2, "unit": "piece"}],
         "makes_ml": 500, "steps": ["Slice the chilies.", "Leave them in the tequila for an hour.", "Strain."]}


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


def _add(data, bar_id, ingredient_id, left=None, **values) -> dict[str, Any]:
    if left is not None:
        values = {"size_ml": 700, "remaining_ml": left, **values}
    return bars.add_item(data, {"bar_id": bar_id, "ingredient_id": ingredient_id, **values}, U)


def _make(data, bar_id, ingredient_id="ginger_syrup", ml=325, times=1, item_id=None):
    return homemade.make(data, ingredient_id, bar_id, ml, times, item_id, U, NOW)


@pytest.fixture
def hot(data) -> str:
    """An infusion of the household's own."""
    one = bars.save_ingredient(data, {"name": "Chili tequila", "parent_id": "blanco_tequila", "flavoured": True}, None, U)
    homemade.save(data, one["id"], {**CHILI, "fresh_days": 60})
    return one["id"]


# --- The built-in recipes ---


def test_the_built_in_recipes_hang_together() -> None:
    """Every ingredient is there, sugar is weighed, and the steps speak of what goes in, each once."""
    assert len(BUILT_IN) == 13
    for name, recipe in BUILT_IN.items():
        assert set(recipe) == {"lines", "makes_ml", "fresh_days", "steps"}, name
        used = [line["ingredient_id"] for line in recipe["lines"]]
        assert name not in used and len(set(used)) == len(used) and set(used) <= set(catalog.INGREDIENTS), name
        for line in recipe["lines"]:
            assert line["unit"] in homemade.UNITS and line["amount"] > 0, name
            assert ("sugar" in line["ingredient_id"]) <= (line["unit"] == "g"), name
        spoken = [one for step in recipe["steps"] for one in step.get("with", ())]
        assert set(spoken) == set(used), name
        assert recipe["steps"] and recipe["fresh_days"] > 0 and catalog.INGREDIENTS[name]["kind"] == "syrup", name


def test_what_a_syrup_makes_is_what_goes_in() -> None:
    """Weight is neither gained nor lost where nothing is strained out."""
    for name in ("simple_syrup", "rich_simple_syrup", "demerara_syrup"):
        recipe = BUILT_IN[name]
        weight = sum(line["amount"] for line in recipe["lines"])
        density = catalog.INGREDIENTS[name].get("density") or catalog.INGREDIENTS["simple_syrup"]["density"]
        assert recipe["makes_ml"] == pytest.approx(weight / density, rel=0.02), name


def test_a_recipe_makes_nothing_count_as_on_hand(data, home) -> None:
    for one in ("ginger", "sugar", "water", "gin", "lemon"):
        _add(data, home, one)
    before = matching.matches(data, TODAY)
    homemade.save(data, "ginger_syrup", {**CHILI, "lines": [{"ingredient_id": "ginger", "amount": 1, "unit": "piece"}]})
    assert matching.matches(data, TODAY) == before


# --- The household's own ---


def test_the_households_recipe_goes_before_the_built_in_one(data) -> None:
    own = {"lines": [{"ingredient_id": "honey", "amount": 300, "unit": "g"}], "makes_ml": 250, "steps": ["Stir."]}
    homemade.save(data, "honey_syrup", own)
    assert bars.homemade(data, "honey_syrup") == {"fresh_days": None, **own}
    assert catalog.INGREDIENTS["honey_syrup"]["homemade"] == BUILT_IN["honey_syrup"]
    homemade.save(data, "honey_syrup", None)
    assert bars.homemade(data, "honey_syrup") == BUILT_IN["honey_syrup"] and not data["ingredient_overrides"]


def test_a_recipe_isnt_passed_down_and_not_made_of_itself(data, hot) -> None:
    under = bars.save_ingredient(data, {"name": "Hotter", "parent_id": hot}, None, U)["id"]
    assert bars.homemade(data, under) is None and bars.homemade(data, "gin") is None
    with _refused("homemade_itself"):
        homemade.save(data, hot, {**CHILI, "lines": [{"ingredient_id": hot, "amount": 1, "unit": "ml"}]})
    with _refused("homemade_nothing"):
        homemade.save(data, hot, {**CHILI, "lines": []})
    with _refused("not_found"):
        homemade.save(data, hot, {**CHILI, "lines": [{"ingredient_id": "nothing", "amount": 1, "unit": "ml"}]})
    assert bars.homemade(data, hot)["steps"] == CHILI["steps"]


def test_what_a_recipe_uses_stays(data, hot) -> None:
    homemade.save(data, "honey_syrup", {**CHILI, "lines": [{"ingredient_id": hot, "amount": 1, "unit": "ml"}]})
    with _refused("ingredient_in_use"):
        bars.delete_ingredient(data, hot)
    homemade.save(data, "honey_syrup", None)
    bars.delete_ingredient(data, hot)


def test_changing_an_ingredient_keeps_its_recipe(data, hot) -> None:
    bars.save_ingredient(data, {"name": "Chilli tequila"}, hot, U)
    assert bars.homemade(data, hot)["makes_ml"] == 500


# --- Made today ---


def test_a_new_bottle(data, home) -> None:
    item, _ = _make(data, home, ml=300)
    assert (item["bar_id"], item["status"], item["size_ml"], item["remaining_ml"]) == (home, "have", 300, 300)
    assert (item["opened_on"], item["homemade"], item["serve"]) == (TODAY.isoformat(), True, False)
    assert fresh.of(data, item, TODAY)["until"] == (TODAY + timedelta(days=14)).isoformat()


def test_into_the_bottle_that_is_there_and_back(data, home) -> None:
    item = _add(data, home, "ginger_syrup", 20, size_ml=250, opened_on="2026-11-01", best_before="2026-12-24", status="low")
    before = deepcopy(data)
    made, done = _make(data, home, item_id=item["id"])
    assert made["id"] == item["id"] and len(data["items"]) == 1
    assert (made["status"], made["size_ml"], made["remaining_ml"], made["best_before"]) == ("have", 325, 325, None)
    homemade.undo(data, done)
    assert data == before


def test_what_went_in_is_taken_and_given_back(data, home, hot) -> None:
    """Twice the recipe takes a litre, from two bottles' worth; what isn't measured isn't touched."""
    tequila, chili = _add(data, home, "blanco_tequila", 600, spares=1), _add(data, home, "chili")
    before = deepcopy(data)
    _, done = _make(data, home, hot, 1000, 2)
    assert amounts.left(tequila) == pytest.approx(300) and chili["status"] == "have"
    homemade.undo(data, done)
    assert len(data["items"]) == 2 and amounts.left(data["items"][tequila["id"]]) == pytest.approx(1300)
    assert data["items"][chili["id"]] == before["items"][chili["id"]]


def test_made_from_what_was_left_of_the_last_one(data, home, hot) -> None:
    """A bottle can go into itself: a line that asks for what it is a kind of."""
    plain = bars.save_ingredient(data, {"name": "House tequila", "parent_id": "blanco_tequila"}, None, U)["id"]
    homemade.save(data, plain, {**CHILI, "lines": CHILI["lines"][:1]})
    item = _add(data, home, plain, 650)
    before = deepcopy(data)
    made, done = _make(data, home, plain, 500, 1, item["id"])
    assert made["remaining_ml"] == 500
    homemade.undo(data, done)
    assert data == before


def test_refused(data, home) -> None:
    item = _add(data, home, "ginger_syrup", 20, spares=1)
    other = _add(data, home, "honey_syrup")
    was = deepcopy(data)
    for item_id in (item["id"], other["id"], "nothing"):
        with _refused("not_found"):
            _make(data, home, item_id=item_id)
    with _refused("not_found"):
        _make(data, "nowhere")
    with _refused("homemade_nothing"):
        _make(data, home, "gin")
    assert data == was


# --- How long it keeps ---


def _until(data, item) -> date:
    return date.fromisoformat(fresh.of(data, item, TODAY)["until"])


def test_homemade_keeps_as_its_recipe_says_and_bought_as_the_ingredient(data, home) -> None:
    item, _ = _make(data, home, "grenadine")
    assert _until(data, item) == TODAY + timedelta(days=14)
    bars.set_status(data, item["id"], "out", TODAY)
    bars.set_status(data, item["id"], "have", TODAY)
    assert not item["homemade"]
    fresh.begin(data, item["id"], TODAY)
    assert _until(data, item) == TODAY + timedelta(days=30)


def test_whose_word_goes_first(data, home) -> None:
    item, _ = _make(data, home, "grenadine")
    fresh.set_days(data, "grenadine", 9)
    assert _until(data, item) == TODAY + timedelta(days=9)
    own = {"lines": BUILT_IN["grenadine"]["lines"], "makes_ml": 300}
    homemade.save(data, "grenadine", own)
    assert _until(data, item) == TODAY + timedelta(days=9)
    homemade.save(data, "grenadine", {**own, "fresh_days": 20})
    assert _until(data, item) == TODAY + timedelta(days=20)
    homemade.save(data, "grenadine", {**own, "fresh_days": 0})
    assert fresh.of(data, item, TODAY) is None


def test_an_infusion_has_a_window_though_its_kind_has_none(data, home, hot) -> None:
    item, _ = _make(data, home, hot, 500)
    assert fresh.of(data, item, TODAY)["days"] == 60
    bought = _add(data, home, hot, opened_on="2026-01-01")
    assert fresh.of(data, bought, TODAY) is None


def test_pouring_on_into_a_bought_one(data, home) -> None:
    """A bottle that was bought beside it, and opened by pouring from it."""
    item, _ = _make(data, home, "grenadine", 300)
    bars.save_item(data, {"spares": 1}, item["id"], U)
    amounts.take(item, 200, TODAY.isoformat())
    assert item["homemade"]
    amounts.take(item, 200, TODAY.isoformat())
    assert not item["homemade"] and item["spares"] == 0


def test_one_tap_says_it_was_made_again(data, home) -> None:
    item, _ = _make(data, home)
    later = TODAY + timedelta(days=20)
    assert fresh.of(data, item, later)["state"] == "past"
    fresh.begin(data, item["id"], later)
    assert item["homemade"] and item["opened_on"] == later.isoformat() and fresh.of(data, item, later)["state"] is None


# --- The store and files ---


def test_a_store_from_before(data, home, hot) -> None:
    item = _add(data, home, "gin")
    old = deepcopy(data)
    for one in (*old["items"].values(), *old["ingredients"].values()):
        del one["homemade"]
    new = upgrade(old, 19)
    assert new["items"][item["id"]]["homemade"] is False and new["ingredients"][hot]["homemade"] is None


def _file(data) -> dict[str, Any]:
    return json.loads(json.dumps(outgoing.backup(data, {}, "0.6.0", NOW)))


def test_a_backup_has_it_all(data, home, hot) -> None:
    _make(data, home, hot, 500)
    homemade.save(data, "honey_syrup", {**CHILI, "lines": [{"ingredient_id": hot, "amount": 1, "unit": "ml"}]})
    back, _ = filed.backup(_file(data))
    for name in ("items", "ingredients", "ingredient_overrides"):
        assert back[name] == data[name]


@pytest.mark.parametrize(
    "change",
    [
        {"lines": [{"ingredient_id": "nothing", "amount": 1, "unit": "ml"}]},
        {"lines": []},
        {"lines": [{"ingredient_id": "gin", "amount": None, "unit": "ml"}]},
        {"lines": [{"ingredient_id": "gin", "amount": 1, "unit": "top_up"}]},
        {"makes_ml": 0},
        {"steps": [{"do": "bottle"}]},
    ],
)
def test_a_damaged_recipe_in_a_file(data, hot, change) -> None:
    file = _file(data)
    file["data"]["ingredients"][hot]["homemade"] |= change
    with pytest.raises(SwizzleError):
        filed.backup(file)


def test_a_shared_recipe_leaves_it_at_home(data, hot) -> None:
    from custom_components.swizzle import recipes

    version = {"name": "Hot", "glass": "rocks", "lines": [{"ingredient_id": hot, "amount": 50, "unit": "ml"}]}
    drink = recipes.add_drink(data, {"name": "Hot one"}, version, U)
    version_id = next(one["id"] for one in data["versions"].values() if one["drink_id"] == drink["id"])
    file = json.loads(json.dumps(outgoing.recipe(data, version_id, "en", "0.6.0", NOW)))
    assert "homemade" not in file["ingredients"][0]
    there = empty_data()
    bars.ensure_start(there, "en")
    new, _ = incoming.add_recipe(there, filed.recipe(file), U)
    assert [one["homemade"] for one in new["ingredients"].values()] == [None]


# --- The commands ---


async def test_the_commands(hass, hass_ws_client, loaded_entry) -> None:
    client = await hass_ws_client(hass)
    store = loaded_entry.runtime_data.store

    async def call(command, **values):
        await client.send_json_auto_id({"type": f"swizzle/homemade/{command}", **values})
        return await client.receive_json()

    bar_id = next(iter(store.data["bars"]))
    assert (await call("save", ingredient_id="ginger_syrup", recipe=CHILI))["success"]
    made = (await call("make", ingredient_id="ginger_syrup", bar_id=bar_id, ml=400))["result"]
    assert made["item"]["remaining_ml"] == 400 and made["item"]["id"] in store.data["items"]
    assert (await call("undo", undo=made["undo"]))["success"] and not store.data["items"]
    assert not (await call("undo", undo=made["undo"]))["success"]
    for wrong in ({"makes_ml": 0}, {"lines": [{"ingredient_id": "gin", "amount": 1, "unit": "rinse"}]}, {"steps": ["x" * 501]}):
        assert not (await call("save", ingredient_id="ginger_syrup", recipe={**CHILI, **wrong}))["success"]
    for _ in range(25):
        await call("make", ingredient_id="ginger_syrup", bar_id=None, ml=400)
    assert len(store.made) == 20
    assert (await call("save", ingredient_id="ginger_syrup", recipe=None))["success"]
    assert records.get(store.data["bars"], bar_id) and not store.data["ingredient_overrides"]


# --- Beside what is kept out of drinks (SPEC §4a) ---


def test_a_bottle_kept_out_of_drinks_is_not_taken_from(data, home, hot) -> None:
    good = _add(data, home, "blanco_tequila", 700, unmixed=True)
    _, done = _make(data, home, hot, 500)
    assert data["items"][good["id"]]["remaining_ml"] == 700 and good["id"] not in [one["item_id"] for one in done["items_used"]]
    plain = _add(data, home, "blanco_tequila", 700)
    _make(data, home, hot, 500)
    assert data["items"][plain["id"]]["remaining_ml"] == 200 and data["items"][good["id"]]["remaining_ml"] == 700


def test_a_store_of_version_20_keeps_what_was_kept_out(data, home) -> None:
    """Version 21 adds what is made at home, and touches nothing version 20 brought."""
    _add(data, home, "blanco_tequila", 700, unmixed=True, ways=["neat"])
    bars.save_ingredient(data, {"name": "My syrup", "kind": "syrup"}, None, U)
    old = deepcopy(data)
    for one in (*old["items"].values(), *old["ingredients"].values()):
        del one["homemade"]
    assert upgrade(old, 20) == data
