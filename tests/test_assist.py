"""Assist: what is asked, what is answered, and what is changed (SPEC §8b)."""

from __future__ import annotations

import json
from pathlib import Path
import re
import shutil
from typing import Any

import pytest

from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import intent, llm
from homeassistant.setup import async_setup_component

from custom_components.swizzle import bars, find, recipes, spoken
from custom_components.swizzle.const import DOMAIN
from custom_components.swizzle.intent import HANDLERS

from .test_shopping import LIST, Groceries, with_list

ROOT = Path(__file__).parents[1]
TEXTS = ROOT / "custom_components/swizzle/assist_responses"
PLACEHOLDER = re.compile(r"\{(\w+)\}")
DONE, ANSWER = intent.IntentResponseType.ACTION_DONE, intent.IntentResponseType.QUERY_ANSWER


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


@pytest.fixture
def home(store) -> str:
    bar = next(iter(store.data["bars"].values()))
    bar["name"] = "Living room"
    return bar["id"]


@pytest.fixture
def cellar(store, home) -> str:
    bar = bars.save_bar(store.data, {"name": "Cellar bar"}, None, None)
    store.async_changed()
    return bar["id"]


@pytest.fixture
def add(store, home):
    def put(*what: str, bar: str | None = home, **more: Any) -> dict[str, Any]:
        for one in what:
            item = bars.add_item(store.data, {"ingredient_id": one, "bar_id": bar, **more}, None)
        store.async_changed()
        return item

    return put


@pytest.fixture
async def ask(hass: HomeAssistant, loaded_entry):
    """Ask, and get what is said and whether something was done."""
    assert await async_setup_component(hass, "intent", {})
    await hass.async_block_till_done()

    async def handle(name: str, *, user: str | None = None, language: str = "en", **slots: str) -> tuple[str, Any]:
        response = await intent.async_handle(
            hass, "test", f"Swizzle{name}", {key: {"value": value} for key, value in slots.items()},
            context=Context(user_id=user), language=language,
        )
        return response.speech["plain"]["speech"], response.response_type

    return handle


@pytest.fixture
def say(ask):
    async def handle(name: str, **slots: Any) -> str:
        return (await ask(name, **slots))[0]

    return handle


# --- The texts ------------------------------------------------------------------


def _table(language: str) -> dict[str, Any]:
    return json.loads((TEXTS / f"{language}.json").read_text(encoding="utf-8"))


def test_every_language_has_every_text() -> None:
    en, sv = _table("en"), _table("sv")
    assert set(en) == set(sv) and set(en["units"]) == set(sv["units"]) and set(en["words"]) == set(sv["words"])
    assert {path.stem for path in TEXTS.glob("*.json")} == {"en", "sv"}
    for key, text in en.items():
        if isinstance(text, str):
            assert sorted(PLACEHOLDER.findall(text)) == sorted(PLACEHOLDER.findall(sv[key])), key


def test_words() -> None:
    english, swedish = find.Words(_table("en")["words"]), find.Words(_table("sv")["words"])
    named = [("gin", ["Gin"]), ("sloe", ["Sloe gin"]), ("lime", ["Limes", "Lime"]), ("ginger", ["Ginger beer"])]
    assert english.find("gin", named) == ["gin"]
    assert english.find("some limes", named) == ["lime"]
    assert english.find("Rémy", [("a", ["Remy Martin"])]) == ["a"]
    assert english.find("ging", named) == []
    assert swedish.find("limen", [("lime", ["Limefrukter", "Lime"])]) == ["lime"]
    assert swedish.find("citronerna", [("lemon", ["Citroner", "Citron"])]) == ["lemon"]
    assert swedish.find("ginet", [("gin", ["Gin"])]) == ["gin"]
    assert english.find("gin and tonic", [("gt", ["Gin & Tonic"])]) == ["gt"]


# --- Loading ----------------------------------------------------------------------


async def test_swizzle_loads_without_assist(hass, loaded_entry) -> None:
    assert not {"intent", "conversation", "llm"} & hass.config.components
    assert not [one for one in intent.async_get(hass) if one.intent_type.startswith("Swizzle")]


async def test_not_set_up(hass, loaded_entry, ask) -> None:
    await hass.config_entries.async_unload(loaded_entry.entry_id)
    assert await ask("WhatCanIMake") == ("Swizzle is not set up.", intent.IntentResponseType.ERROR)


# --- What can I make? -----------------------------------------------------------------


async def test_what_can_i_make(ask, say, add, cellar, store) -> None:
    said, kind = await ask("WhatCanIMake")
    assert (said.startswith("No drink can be made right now."), kind) == (True, ANSWER)
    add("gin", "campari", "sweet_vermouth", "orange")
    assert await say("WhatCanIMake") == "At Living room you can make 3 drinks: Negroni, Garibaldi and Milano-Torino."
    add("white_rum", "lime", bar=cellar)
    said = await say("WhatCanIMake")
    assert "At Living room you can make" in said and "At Cellar bar you can make" in said
    assert "Negroni" not in await say("WhatCanIMake", bar="the cellar bar")
    assert await say("WhatCanIMake", bar="attic") == "I found no bar called attic."
    bars.put_away(store.data, cellar, True)
    store.async_changed()
    assert await say("WhatCanIMake", bar="cellar bar") == "Cellar bar is put away."


async def test_what_can_i_make_with_something(say, add, cellar) -> None:
    add("london_dry_gin", "campari", "sweet_vermouth", "orange", "lemon", "simple_syrup")
    said = await say("WhatCanIMake", ingredient="gin", bar="living room")
    assert said.startswith("With gin at Living room you can make") and "Negroni" in said and "Americano" not in said
    # What a lemon is squeezed for has lemon in it.
    assert "Lemonade" in await say("WhatCanIMake", ingredient="lemons", bar="living room")
    assert await say("WhatCanIMake", ingredient="tequila") == "No drink with tequila can be made right now."
    assert await say("WhatCanIMake", ingredient="gin at the cellar bar") == (
        "No drink with gin can be made at Cellar bar right now."
    )
    # A bottle that is kept out of drinks goes in none, but it is there.
    add("bourbon", label="Sunday best", unmixed=True)
    assert await say("WhatCanIMake", ingredient="Sunday best") == "No drink with Sunday best can be made right now."
    assert await say("WhatCanIMake", ingredient="unobtainium") == "I know nothing called unobtainium."


# --- How do I make a Negroni? -----------------------------------------------------------


async def test_how_to_make(say, store) -> None:
    assert await say("HowToMake", drink="a negroni") == (
        "Negroni. 30 ml gin, 30 ml Campari and 30 ml sweet vermouth. Pour it into the glass over ice and stir gently. "
        "Glass: Rocks glass. Garnish with ½ orange slice."
    )
    store.data["settings"]["units"] = "cl"
    assert await say("HowToMake", drink="negroni", language="sv") == (
        "Negroni. 3 cl gin, 3 cl Campari och 3 cl söt vermouth. Häll i glaset över is och rör om försiktigt. "
        "Glas: Lowballglas. Garnera med ½ skiva apelsin."
    )
    assert await say("HowToMake", drink="zorp") == "I know no drink called zorp."


async def test_how_to_make_reads_the_house_version(say, store) -> None:
    first = recipes.version(store.data, "negroni.classic")
    values = {key: first[key] for key in ("glass", "method", "ice", "garnish")} | {"name": "Ours", "lines": [
        {"ingredient_id": "gin", "amount": 40}, {"ingredient_id": "campari", "amount": 20}]}
    mine = recipes.add_version(store.data, "negroni", values, None)
    recipes.set_house_version(store.data, mine["id"])
    assert (await say("HowToMake", drink="negroni")).startswith("Negroni, Ours. 40 ml gin and 20 ml Campari.")


async def test_a_version_by_its_own_name(ask, say, store, home) -> None:
    first = recipes.version(store.data, "negroni.classic")
    values = {key: first[key] for key in ("glass", "method", "ice", "garnish")}
    for drink_id, name, gin in (("negroni", "Dad's special", 40), ("negroni", "Dry", 50), ("dry_martini", "House rules", 60)):
        lines = [{"ingredient_id": "gin", "amount": gin}]
        mine = recipes.add_version(store.data, drink_id, {**values, "name": name, "lines": lines}, None)
        if gin == 40:
            dads = mine["id"]
    store.async_changed()
    assert (await say("HowToMake", drink="dads special")).startswith("Negroni, Dad's special. 40 ml gin.")
    assert (await say("HowToMake", drink="a dry negroni")).startswith("Negroni, Dry. 50 ml gin.")
    assert (await say("HowToMake", drink="dry martini")).startswith("Dry Martini, Classic.")  # the drink goes first
    assert await say("HowToMake", drink="classic") == "I know no drink called classic."
    await ask("Made", drink="dads special")
    (pour,) = store.data["pours"].values()
    assert (pour["version_id"], pour["bar_id"]) == (dads, home)


# --- Do we have Campari? ------------------------------------------------------------------


async def test_do_we_have(ask, say, add) -> None:
    assert await ask("DoWeHave", thing="Campari") == ("No, you have no Campari at home.", ANSWER)
    campari = add("campari")
    assert await say("DoWeHave", thing="Campari") == "Yes, you have Campari."
    campari["status"] = "low"
    assert await say("DoWeHave", thing="Campari") == "Yes, you have Campari, but you are running low."
    campari["status"] = "out"
    assert await say("DoWeHave", thing="Campari") == "No, you are out of Campari."
    assert await say("DoWeHave", thing="ice") == "I count on ice always being there."
    add("lemon")
    assert await say("DoWeHave", thing="lemon juice") == "No lemon juice, but you can make it from lemons."
    add("lager", label="Pilsner Urquell")
    add("stout", label="Guinness")
    assert await say("DoWeHave", thing="beer") == "Yes, you have Pilsner Urquell and Guinness."


async def test_do_we_have_a_brand(say, add) -> None:
    add("london_dry_gin", label="Beefeater")
    assert await say("DoWeHave", thing="Tanqueray") == "No, you have no Tanqueray at home."
    assert await say("DoWeHave", thing="beefeater") == "Yes, you have Beefeater."
    assert await say("DoWeHave", thing="gin") == "Yes, you have Beefeater."


async def test_do_we_have_with_several_bars(say, add, cellar, store) -> None:
    add("gin", label="Beefeater")
    add("gin", label="Beefeater", bar=cellar)
    add("campari", bar=cellar)
    assert await say("DoWeHave", thing="gin") == "Yes, you have Beefeater at Living room and Beefeater at Cellar bar."
    assert await say("DoWeHave", thing="Campari") == "Yes, you have Campari at Cellar bar."
    assert await say("DoWeHave", thing="Campari", bar="living room") == "No, you have no Campari at Living room."
    assert await say("DoWeHave", thing="Campari at the cellar bar") == "Yes, you have Campari."
    bars.put_away(store.data, cellar, True)
    store.async_changed()
    assert await say("DoWeHave", thing="Campari") == "You have Campari at Cellar bar, but that bar is put away."


# --- We're out of limes ----------------------------------------------------------------------


async def test_out_of(ask, say, add) -> None:
    lime = add("lime")
    assert await ask("OutOf", thing="limes") == ("I have marked limes as out.", DONE)
    assert lime["status"] == "out"
    assert await ask("OutOf", thing="limes") == ("I had already marked limes as out.", ANSWER)
    assert await ask("OutOf", thing="mint") == ("There was no mint in the bar to mark as out.", ANSWER)


async def test_out_of_puts_it_on_the_list(hass, ask, add, store) -> None:
    entity = await with_list(hass, Groceries())
    store.data["settings"]["shopping_list"] = LIST
    add("lime")
    gin = add("gin", label="Beefeater", spares=1)
    assert await ask("OutOf", thing="limes") == ("I have marked limes as out. It is on the shopping list now.", DONE)
    # The next bottle only has to be opened: nothing to buy yet.
    assert await ask("OutOf", thing="Beefeater") == ("I have marked Beefeater as out. There is still 1 unopened.", DONE)
    assert gin["status"] == "out"
    # Something nobody has written down is still something to buy.
    assert await ask("OutOf", thing="mint") == (
        "There was no mint in the bar to mark as out. It is on the shopping list now.", DONE,
    )
    assert entity.texts == ["Limes", "Mint"]
    # Swizzle knows what each is for, once it is ticked off (SPEC §8a).
    lime = next(one["id"] for one in store.data["items"].values() if one["ingredient_id"] == "lime")
    assert [(one["item_ids"], one["ingredient_id"]) for one in store.data["list_entries"].values()] == [([lime], None), ([], "mint")]
    entity.fails = True
    add("campari")
    said, kind = await ask("OutOf", thing="Campari")
    assert kind is DONE and said.startswith("I have marked Campari as out. I couldn't put it on the shopping list.")


async def test_out_of_what_is_always_there(ask, store) -> None:
    said, _ = await ask("OutOf", thing="ice")
    assert said == "I have marked ice as out."
    assert [(one["ingredient_id"], one["status"]) for one in store.data["items"].values()] == [("ice", "out")]


async def test_out_of_asks_which_bar(ask, add, cellar) -> None:
    here, there = add("lime"), add("lime", bar=cellar)
    assert await ask("OutOf", thing="limes") == ("Which bar: Living room or Cellar bar? Say it again with the bar.", ANSWER)
    assert (here["status"], there["status"]) == ("have", "have")
    assert await ask("OutOf", thing="limes at the cellar bar") == ("I have marked limes as out at Cellar bar.", DONE)
    assert (here["status"], there["status"]) == ("have", "out")
    # Then there is only one it can be.
    assert await ask("OutOf", thing="limes") == ("I have marked limes as out at Living room.", DONE)


async def test_out_of_asks_which_one(ask, add) -> None:
    beefeater, tanqueray = add("london_dry_gin", label="Beefeater"), add("london_dry_gin", label="Tanqueray")
    assert await ask("OutOf", thing="gin") == ("Which one: Beefeater or Tanqueray?", ANSWER)
    assert await ask("OutOf", thing="tanqueray") == ("I have marked Tanqueray as out.", DONE)
    assert (beefeater["status"], tanqueray["status"]) == ("have", "out")


async def test_out_of_a_brand_leaves_the_others_alone(ask, add) -> None:
    beefeater = add("london_dry_gin", label="Beefeater")
    assert (await ask("OutOf", thing="Tanqueray"))[1] is ANSWER
    assert beefeater["status"] == "have"


# --- I made a Negroni ---------------------------------------------------------------------------


async def test_made(ask, store, home, hass_admin_user) -> None:
    assert await ask("Made", drink="a negroni", user=hass_admin_user.id) == ("Logged: Negroni.", DONE)
    (pour,) = store.data["pours"].values()
    assert (pour["version_id"], pour["bar_id"], pour["made_by"]) == ("negroni.classic", home, hass_admin_user.id)


async def test_made_asks_which_bar(ask, store, add, cellar) -> None:
    question = ("Which bar: Living room or Cellar bar? Say it again with the bar.", ANSWER)
    assert await ask("Made", drink="negroni") == question
    assert store.data["pours"] == {}
    assert await ask("Made", drink="negroni", bar="cellar bar") == ("Logged: Negroni at Cellar bar.", DONE)
    add("white_rum", "lime")
    assert await ask("Made", drink="daiquiri") == ("Logged: Daiquiri at Living room.", DONE)


async def test_a_read_only_user(hass, hass_admin_user, ask, store, add) -> None:
    user = await hass.auth.async_create_user("Guest")
    store.data["settings"]["read_only_users"] = [user.id]
    lime = add("lime")
    said, kind = await ask("OutOf", thing="limes", user=user.id)
    assert (said, kind) == ("An admin has made you read-only, so you can't change this.", ANSWER)
    assert lime["status"] == "have"
    assert (await ask("DoWeHave", thing="limes", user=user.id))[0] == "Yes, you have limes."
    assert (await ask("Made", drink="negroni", user=user.id))[1] is DONE


async def test_swedish(ask, add, cellar) -> None:
    add("lime", bar=cellar)
    assert (await ask("DoWeHave", thing="limefrukter", language="sv"))[0] == "Ja, limefrukter finns i Cellar bar."
    assert (await ask("OutOf", thing="limen", language="sv"))[0] == "Jag har markerat limefrukter som slut i Cellar bar."


# --- Agents ------------------------------------------------------------------------------------------


async def test_agents_get_the_intents_as_tools(hass, loaded_entry, ask) -> None:
    assert await async_setup_component(hass, "homeassistant", {})
    assert await async_setup_component(hass, "llm", {})
    await hass.async_block_till_done()
    context = llm.LLMContext(platform="test", context=Context(), language="en", assistant="conversation", device_id=None)
    api = await llm.async_get_api(hass, llm.LLM_API_ASSIST, context)
    tools = {tool.name: tool for tool in api.tools if tool.name.startswith(DOMAIN)}
    assert set(tools) == {f"swizzle__{one.intent_type}" for one in HANDLERS}
    assert "swizzle__SwizzleOutOf" in api.api_prompt


# --- The sentences in docs/assist ----------------------------------------------------------------------


SAID = {
    "en": [
        ("what can I make", "At Living room you can make"),
        ("what can I drink tonight", "At Living room you can make"),
        ("what cocktails can we make", "At Living room you can make"),
        ("what can I make with gin", "With gin"),
        ("what can I make at the bar", "At Living room you can make"),
        ("what drinks can I make at the cellar bar", "At Cellar bar"),
        ("how do I make a Negroni", "Negroni. 30 ml gin"),
        ("what goes in a Negroni", "Negroni. 30 ml gin"),
        ("do we have Campari", "Yes, you have Campari at Living room"),
        ("do we have any limes", "Yes, you have limes at Cellar bar"),
        ("what beer do we have", "Yes, you have Guinness at Living room"),
        ("we're out of limes", "I have marked limes as out at Cellar bar."),
        ("we are out of orange at the living room", "I have marked oranges as out at Living room."),
        ("I made a Negroni", "Logged: Negroni at Living room."),
        ("I made a daiquiri at the cellar bar", "Logged: Daiquiri at Cellar bar."),
    ],
    "sv": [
        ("vad kan vi dricka ikväll", "I Living room kan du göra"),
        ("vad kan jag göra för drinkar", "I Living room kan du göra"),
        ("vilka drinkar kan jag göra", "I Living room kan du göra"),
        ("vad kan jag göra med gin", "Med gin"),
        ("vilka drinkar kan vi göra i cellar bar", "I Cellar bar"),
        ("hur gör jag en Negroni", "Negroni. 30 ml gin"),
        ("vad är det i en Negroni", "Negroni. 30 ml gin"),
        ("har vi Campari", "Ja, Campari finns i Living room."),
        ("vilken öl har vi", "Ja, Guinness finns i Living room."),
        ("vi har slut på lime", "Jag har markerat limefrukter som slut i Cellar bar."),
        ("apelsinerna är slut", "Jag har markerat apelsiner som slut i Living room."),
        ("jag gjorde en Negroni", "Loggat: Negroni i Living room."),
    ],
}


@pytest.fixture
async def talk(hass: HomeAssistant, loaded_entry, tmp_path, add, cellar):
    """Home Assistant's own assistant, with the sentence files where a user puts them."""
    pytest.importorskip("hassil")
    pytest.importorskip("home_assistant_intents")
    hass.config.config_dir = str(tmp_path)
    for language in SAID:
        folder = tmp_path / "custom_sentences" / language
        folder.mkdir(parents=True)
        shutil.copy(ROOT / f"docs/assist/{language}/swizzle.yaml", folder)
    add("gin", "campari", "sweet_vermouth", "orange")
    add("stout", label="Guinness")
    add("white_rum", "lime", bar=cellar)
    assert await async_setup_component(hass, "homeassistant", {})
    assert await async_setup_component(hass, "conversation", {})
    await hass.async_block_till_done()
    from homeassistant.components import conversation

    async def process(text: str, language: str) -> str:
        result = await conversation.async_converse(hass, text, None, Context(), language)
        return result.response.speech["plain"]["speech"]

    return process


@pytest.mark.parametrize("language", list(SAID))
async def test_the_sentences(talk, language: str) -> None:
    heard = {text: await talk(text, language) for text, _ in SAID[language]}
    assert {text: said for text, said in heard.items() if not said.startswith(dict(SAID[language])[text])} == {}


@pytest.mark.parametrize("language", list(SAID))
def test_the_sentence_files_name_real_intents(language: str) -> None:
    from homeassistant.util.yaml import load_yaml

    sentences = load_yaml(ROOT / f"docs/assist/{language}/swizzle.yaml")
    assert sentences["language"] == language
    assert set(sentences["intents"]) == {one.intent_type for one in HANDLERS}


def test_the_texts_are_loaded_with_the_errors() -> None:
    assert spoken._load()["sv"]["errors"]["read_only"].startswith("En administratör")


async def test_a_swap_is_named(store, ask, add) -> None:
    add("gin", "aperol", "sweet_vermouth", "orange")
    assert "Negroni" not in (await ask("WhatCanIMake"))[0]
    bars.set_swaps(store.data, "campari", ["aperol"])
    store.async_changed()
    assert "Negroni with Aperol instead of Campari" in (await ask("WhatCanIMake"))[0]
    assert "Negroni med Aperol i stället för Campari" in (await ask("WhatCanIMake", language="sv"))[0]
