"""The actions (SPEC §8c), and who may run which (SPEC §10)."""

from __future__ import annotations

from datetime import timedelta
import json
from pathlib import Path
from typing import Any

import pytest

from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import ServiceValidationError, UnknownUser
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from homeassistant.util.yaml import load_yaml

from custom_components.swizzle import access, bars, catalog, recipes, services
from custom_components.swizzle.const import DOMAIN

from .test_shopping import LIST, Groceries, with_list

INTEGRATION = Path(services.__file__).parent


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


@pytest.fixture
def home(store) -> str:
    return next(iter(store.data["bars"]))


@pytest.fixture
def add(store, home):
    """Put things in the bar."""

    def put(*what: str, bar: str | None = home, **more: Any) -> str:
        for one in what:
            item = bars.add_item(store.data, {"ingredient_id": one, "bar_id": bar, **more}, None)
        store.async_changed()
        return item["id"]

    return put


@pytest.fixture
def cellar(store) -> str:
    bar = bars.save_bar(store.data, {"name": "Cellar"}, None, None)
    store.async_changed()
    return bar["id"]


@pytest.fixture
def run(hass: HomeAssistant, loaded_entry):
    async def call(name: str, *, user: str | None = None, **data: Any) -> Any:
        return await hass.services.async_call(
            DOMAIN, name, data, blocking=True, return_response=True, context=Context(user_id=user)
        )

    return call


@pytest.fixture
def why(run):
    async def refused(name: str, **data: Any) -> str:
        with pytest.raises(ServiceValidationError) as err:
            await run(name, **data)
        assert err.value.translation_domain == DOMAIN
        return err.value.translation_key

    return refused


async def _guest(hass, store) -> str:
    user = await hass.auth.async_create_user("Guest")
    store.data["settings"]["read_only_users"] = [user.id]
    return user.id


# --- All of them ------------------------------------------------------------------


async def test_every_action_is_marked_described_and_drawn(hass: HomeAssistant, loaded_entry) -> None:
    registered = set(hass.services.async_services_for_domain(DOMAIN))
    assert registered == set(services.ACTIONS)
    assert all(access.access_of(action) in access.KINDS for action, *_ in services.ACTIONS.values())
    described = await hass.async_add_executor_job(load_yaml, INTEGRATION / "services.yaml")
    texts = json.loads((INTEGRATION / "translations/en.json").read_text())["services"]
    icons = json.loads((INTEGRATION / "icons.json").read_text())["services"]
    assert set(described) == set(texts) == set(icons) == registered
    for name, (_, schema, _) in services.ACTIONS.items():
        schema = getattr(schema, "validators", [schema])[0]
        fields = {str(key) for key in schema.schema}
        assert fields == set(described[name]["fields"]) == set(texts[name]["fields"]), name


async def test_not_loaded(hass, loaded_entry, why) -> None:
    await hass.config_entries.async_unload(loaded_entry.entry_id)
    assert await why("what_can_i_make") == "not_loaded"


async def test_a_user_who_doesnt_exist_changes_nothing(run, add) -> None:
    add("lime")
    with pytest.raises(UnknownUser):
        await run("set_item_status", user="nobody", item="Limes", status="out")


# --- What can I make ----------------------------------------------------------------

FIELDS = {"type", "name", "families", "base", "abv", "alcohol", "swaps", "path"}


async def test_what_can_i_make(run, add) -> None:
    add("london_dry_gin", label="Tanqueray")
    add("campari", "sweet_vermouth", "orange")
    add("lager", label="Pilsner Urquell", abv=4.4)
    add("bourbon", status="out")
    answer = await run("what_can_i_make")
    assert set(answer) == {"entries"}
    entries = answer["entries"]
    assert all(set(one) == FIELDS for one in entries)
    assert entries[0] == {
        "type": "drink", "name": "Negroni", "families": ["stirred_strong"], "base": ["gin"], "abv": 24, "alcohol": True,
        "swaps": [], "path": "/swizzle/drinks/drink/negroni",
    }
    assert [(one["type"], one["name"], one["base"], one["abv"]) for one in entries if one["type"] != "drink"] == [
        ("served", "Pilsner Urquell", ["beer", "lager"], 4.4),
        ("served", "Sweet vermouth", ["vermouth", "sweet_vermouth"], 16),
        ("served", "Water", ["water"], 0),
        ("bottle", "Tanqueray", ["gin", "london_dry_gin"], 43),
    ]


async def test_what_can_i_make_in_another_language(run, add) -> None:
    add("white_rum", "lime")
    names = [one["name"] for one in (await run("what_can_i_make", language="sv"))["entries"]]
    assert "Daiquiri" in names and "Ljus rom" in names


async def test_what_has_to_be_fetched_is_left_out(store, run, add, cellar) -> None:
    add("gin", "campari")
    add("sweet_vermouth", "orange", bar=cellar)
    drinks = [one["name"] for one in (await run("what_can_i_make"))["entries"] if one["type"] == "drink"]
    assert "Negroni" not in drinks
    add("sweet_vermouth")
    drinks = [one["name"] for one in (await run("what_can_i_make"))["entries"] if one["type"] == "drink"]
    assert "Negroni" in drinks


async def test_the_answer_says_nothing_about_the_household(store, run, add, cellar) -> None:
    """Not which bar, how much, who, or what anyone thought of it: the same gin at two bars is one."""
    add("gin", label="Beefeater", notes="From Kim")
    add("gin", label="Beefeater", bar=cellar)
    entries = (await run("what_can_i_make"))["entries"]
    assert [one["name"] for one in entries if one["type"] == "bottle"] == ["Beefeater"]
    told = json.dumps(entries)
    assert not [word for word in ("Kim", "Cellar", cellar) if word in told]


async def test_asking_changes_nothing(store, run, add) -> None:
    add("gin", "campari", "sweet_vermouth", "orange", size_ml=700)
    before = json.dumps(store.data)
    await run("what_can_i_make")
    await run("get_recipe", drink="Negroni")
    assert json.dumps(store.data) == before


async def test_a_hidden_drink_and_a_put_away_bar_are_left_out(store, run, add, cellar) -> None:
    add("white_rum", "lime", bar=cellar)
    assert "Daiquiri" in [one["name"] for one in (await run("what_can_i_make"))["entries"]]
    bars.put_away(store.data, cellar, True)
    store.async_changed()
    entries = (await run("what_can_i_make"))["entries"]
    assert [one["name"] for one in entries if one["type"] != "served"] == []


async def test_a_users_own_ingredient_and_drink(store, run, add) -> None:
    own = bars.save_ingredient(store.data, {"name": "Rhubarb gin", "parent_id": "gin", "kind": None}, None, None)["id"]
    first = {"name": "One", "glass": "coupe", "method": "shake", "lines": [{"ingredient_id": own, "amount": 60}]}
    recipes.add_drink(store.data, {"name": "Rhubarb sour", "families": ["sour"]}, first, None)
    add(own)
    entry = (await run("what_can_i_make"))["entries"][0]
    # The household's own come first, and only the built-in ids above theirs are told.
    assert (entry["name"], entry["base"], entry["families"]) == ("Rhubarb sour", ["gin"], ["sour"])


def test_the_family_keys_are_a_promise() -> None:
    """Vitola and people's automations know these: never rename one (SPEC §8c)."""
    assert {
        "sour", "stirred_strong", "highball", "fizz", "spritz", "tiki", "flip", "punch", "frozen", "creamy", "hot", "shot",
        "non_alcoholic",
    } <= set(catalog.LISTS["families"])


# --- Get recipe ---------------------------------------------------------------------


async def test_get_recipe(run) -> None:
    recipe = await run("get_recipe", drink="negroni")
    assert (recipe["name"], recipe["glass"], recipe["method"], recipe["abv"]) == ("Negroni", "Rocks glass", "build", 24)
    assert [one["text"] for one in recipe["lines"]] == ["30 ml gin", "30 ml Campari", "30 ml sweet vermouth"]
    assert recipe["text"].startswith("30 ml gin, 30 ml Campari and 30 ml sweet vermouth.")


async def test_get_recipe_by_name_version_and_language(run) -> None:
    recipe = await run("get_recipe", drink="Dry Martini", version="fifty-fifty", language="sv")
    assert recipe["version_id"] == "dry_martini.fifty_fifty"
    assert recipe["lines"][0]["text"] == "45 ml gin"


async def test_a_name_that_isnt_one_is_refused(why) -> None:
    assert await why("get_recipe", drink="Negronj") == "drink_unknown"
    assert await why("get_recipe", drink="Negroni", version="Frozen") == "version_unknown"


# --- Log a pour ----------------------------------------------------------------------


async def test_log_pour_is_the_callers_own(store, run, home, hass_admin_user) -> None:
    when = dt_util.now() - timedelta(hours=2)
    answer = await run(
        "log_pour", user=hass_admin_user.id, drink="Negroni", servings=2, rating=4.5, made_on=when.isoformat(),
        **{"for": "Kim"},
    )
    pour = store.data["pours"][answer["pour_id"]]
    assert (pour["version_id"], pour["bar_id"], pour["servings"], pour["for"]) == ("negroni.classic", home, 2, "Kim")
    assert (pour["made_by"], pour["ratings"]) == (hass_admin_user.id, {hass_admin_user.id: 4.5})
    assert dt_util.parse_datetime(pour["made_on"]) == when


async def test_an_automation_logs_a_pour_that_is_nobodys(store, run) -> None:
    answer = await run("log_pour", drink="Negroni", rating=4)
    pour = store.data["pours"][answer["pour_id"]]
    assert (pour["made_by"], pour["ratings"]) == (None, {})


async def test_log_pour_lowers_the_bottle(store, run, add) -> None:
    gin = add("gin", size_ml=700, remaining_ml=700)
    await run("log_pour", drink="Gin and tonic")
    assert store.data["items"][gin]["remaining_ml"] == 650


async def test_log_pour_of_something_served(store, run, add, home) -> None:
    beer = add("lager", label="Pilsner Urquell", count=6)
    answer = await run("log_pour", item="pilsner urquell", serving="bottle")
    assert (answer["item_id"], answer["bar_id"], store.data["items"][beer]["count"]) == (beer, home, 5)


async def test_log_pour_with_several_bars(store, run, why, add, home, cellar) -> None:
    assert await why("log_pour", drink="Negroni") == "which_bar"
    assert await why("log_pour", drink="Negroni", bar="Attic") == "bar_unknown"
    assert (await run("log_pour", drink="Negroni", bar="cellar"))["bar_id"] == cellar
    # It can only be made at one of them, so that is where it was.
    add("white_rum", "lime", bar=cellar)
    assert (await run("log_pour", drink="Daiquiri"))["bar_id"] == cellar
    bars.put_away(store.data, cellar, True)
    store.async_changed()
    assert await why("log_pour", drink="Negroni", bar="Cellar") == "bar_away"
    assert (await run("log_pour", drink="Negroni"))["bar_id"] == home


async def test_log_pour_in_the_future(why) -> None:
    tomorrow = (dt_util.now() + timedelta(days=1)).isoformat()
    assert await why("log_pour", drink="Negroni", made_on=tomorrow) == "in_the_future"


async def test_a_read_only_user_logs_their_own_and_changes_nothing_else(hass, hass_admin_user, store, run, why, add) -> None:
    lime, guest = add("lime"), await _guest(hass, store)
    answer = await run("log_pour", user=guest, drink="Negroni", rating=5)
    assert store.data["pours"][answer["pour_id"]]["made_by"] == guest
    assert (await run("what_can_i_make", user=guest))["entries"]
    assert await why("set_item_status", user=guest, item="Limes", status="out") == "read_only"
    assert await why("add_to_shopping_list", user=guest, items=["Limes"]) == "read_only"
    assert store.data["items"][lime]["status"] == "have"


# --- An item's status ------------------------------------------------------------------


async def test_set_item_status(store, run, why, add) -> None:
    lime = add("lime")
    for said in ("Limes", "lime", lime):
        store.data["items"][lime]["status"] = "have"
        assert (await run("set_item_status", item=said, status="out"))["item_id"] == lime
        assert store.data["items"][lime]["status"] == "out"
    assert await why("set_item_status", item="Mint", status="out") == "item_unknown"


async def test_set_item_status_never_guesses(store, run, why, add, home, cellar) -> None:
    here, there = add("lime"), add("lime", bar=cellar)
    assert await why("set_item_status", item="Limes", status="out") == "which_bar"
    await run("set_item_status", item="Limes", status="low", bar="Cellar")
    # A brand is only a bottle that says so: another London dry gin isn't Tanqueray.
    add("london_dry_gin", label="Bombay Sapphire")
    assert await why("set_item_status", item="Gordon's", status="out") == "item_unknown"
    assert [store.data["items"][one]["status"] for one in (here, there)] == ["have", "low"]
    add("gin", label="Beefeater")
    add("gin", label="Tanqueray")
    assert await why("set_item_status", item="gin", status="out") == "which_item"
    add("gin", label="Tanqueray", size_ml=1000)
    assert await why("set_item_status", item="Tanqueray", status="out") == "several_alike"
    shared = add("lime", bar=None)
    assert (await run("set_item_status", item="Limes", status="out", bar="shared"))["item_id"] == shared


# --- The shopping list ------------------------------------------------------------------


async def test_add_to_shopping_list(hass, store, run, why, add) -> None:
    assert await why("add_to_shopping_list", items=["Limes"]) == "no_list"
    entity = await with_list(hass, Groceries())
    store.data["settings"]["shopping_list"] = LIST
    add("london_dry_gin", label="Tanqueray")
    answer = await run("add_to_shopping_list", items=["Limes", "tanqueray", "campari", "Limes"])
    assert answer == {"added": ["Limes", "Tanqueray (London dry gin)", "Campari"], "already": []}
    assert entity.texts == answer["added"]
    assert await why("add_to_shopping_list", items=["Milk chocolate frogs"]) == "item_unknown"


async def test_set_item_status_leaves_the_list_alone(hass, store, run, add) -> None:
    entity = await with_list(hass, Groceries())
    store.data["settings"]["shopping_list"] = LIST
    add("lime")
    await run("set_item_status", item="Limes", status="out")
    assert entity.texts == []


async def test_errors_are_read_in_the_users_language(hass, loaded_entry, hass_ws_client) -> None:
    assert await async_setup_component(hass, "homeassistant", {})
    client = await hass_ws_client(hass)
    await client.send_json_auto_id(
        {"type": "call_service", "domain": DOMAIN, "service": "get_recipe", "service_data": {"drink": "Nope"}, "return_response": True}
    )
    error = (await client.receive_json())["error"]
    assert (error["translation_key"], error["translation_placeholders"]) == ("drink_unknown", {"name": "Nope"})


async def test_a_swap_is_named(store, run, add) -> None:
    add("gin", "aperol", "sweet_vermouth", "orange")
    bars.set_swaps(store.data, "campari", ["aperol"])
    store.async_changed()
    found = {one["name"]: one["swaps"] for one in (await run("what_can_i_make"))["entries"]}
    assert found["Negroni"] == [{"for": "Campari", "use": "Aperol"}]
