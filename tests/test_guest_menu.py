"""What a guest sees on Swizzle's guest page (SPEC §7b): the fields on the list and nothing else."""

from __future__ import annotations

from datetime import timedelta
import io
import json
from pathlib import Path
from typing import Any

from PIL import Image
import pytest

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.swizzle import bars, catalog, collected, evenings, menus, outgoing, photos, pours, recipes, wants
from custom_components.swizzle.const import DOMAIN

from .pages import OnePage

BASE = f"/api/{DOMAIN}/guest"

# The whole answer. A field that isn't here must not reach a guest: adding one is a decision, made in
# SPEC §7b first ("What Swizzle shows").
ANSWER = {"title", "entries", "link", "other", "ordering", "orders", "blind"}
ENTRY = {
    "id", "name", "photo_id", "group", "glass", "glass_name", "ingredients", "abv", "alcohol", "families", "occasions",
    "producer", "style", "vintage", "unavailable", "temperature", "ways",
}  # fmt: skip

# Every private thing in the store below holds this word or this number, so one search finds any that got out.
SECRET = "Zebra"
NUMBER = 7391
U = "u1"


def _photo(store, *places: tuple[str, str], shade: int = 90) -> str:
    out = io.BytesIO()
    Image.new("RGB", (900, 600), (shade, 70, 30)).save(out, "JPEG")
    kept = photos.keep(out.getvalue(), photos.directory(store.hass))
    photo_id = f"{len(store.data['photos']):032x}"
    store.data["photos"][photo_id] = {
        "id": photo_id, "created_at": dt_util.utcnow().isoformat(), "created_by": U, "placed": False, **kept,
    }  # fmt: skip
    for of, record_id in places:
        photos.put(store.data, of, record_id, [photo_id], U)
    return photo_id


@pytest.fixture
def house(hass: HomeAssistant, loaded_entry, tmp_path, monkeypatch) -> dict[str, Any]:
    """A home with something private in every place there is."""
    monkeypatch.setattr(photos, "directory", lambda _: tmp_path / "photos")
    store = loaded_entry.runtime_data.store
    data = store.data
    home = next(iter(data["bars"]))
    ids: dict[str, Any] = {"store": store, "home": home}
    data["bars"][home] |= {"name": f"{SECRET} bar", "notes": SECRET}
    cellar = bars.save_bar(data, {"name": f"{SECRET} cellar"}, None, U)["id"]
    ids["cellar"] = cellar

    def item(ingredient_id: str, bar_id: str = home, **values: Any) -> str:
        given = {"bar_id": bar_id, "ingredient_id": ingredient_id, "notes": SECRET, "size_ml": NUMBER, **values}
        return bars.add_item(data, given, U)["id"]

    for one in ("gin", "sweet_vermouth", "lime", "rye_whiskey"):
        item(one, label=f"{SECRET} {one}", producer=SECRET, serve=False)
    ids["campari"] = item("campari", label=f"{SECRET} bitter", serve=False)
    ids["beer"] = item(
        "ipa", label="Hop Garden", producer="A brewery", serve=True, abv=6.4, vintage=None, bought_on="1987-06-05"
    )
    ids["wine"] = item("red_wine", label="House red", producer="A winery", serve=True, vintage=2019, abv=None)
    ids["cola"] = item("cola", serve=True)

    line = {"ingredient_id": "gin", "amount": NUMBER, "unit": "ml", "how": None}
    version = {"name": f"{SECRET}'s", "glass": "coupe", "lines": [line], "notes": SECRET, "source_text": SECRET}
    ids["own"] = recipes.add_drink(data, {"name": "House drink", "notes": SECRET}, version, U)["id"]
    ids["own_version"] = recipes.house_version(data, ids["own"])["id"]

    ids["cover"] = _photo(store, ("drink", "negroni"))
    ids["label"] = _photo(store, ("item", ids["beer"]))
    pour = pours.log(data, {"version_id": "negroni.classic", "bar_id": home, "notes": SECRET, "for": SECRET}, U, dt_util.utcnow())
    ids["night"] = _photo(store, ("pour", pour["id"]))
    wants.add(data, {"text": SECRET, "note": SECRET}, U)
    collected.save(data, {"name": SECRET, "note": SECRET, "drink_ids": ["negroni", ids["own"]]}, None, U)
    ids["menu"] = menus.save(
        data,
        {
            "name": "Summer night",
            "notes": SECRET,
            "entries": [
                {"item_id": ids["beer"]},
                {"version_id": ids["own_version"]},
                {"ingredient_id": "water"},
                {"version_id": "negroni.classic"},
                {"version_id": "daiquiri.classic"},
            ],
        },
        None,
        U,
    )["id"]
    evenings.save(data, {"bar_id": home, "name": SECRET, "notes": SECRET}, None, U, dt_util.utcnow())
    store.async_changed()
    return ids


@pytest.fixture
def page(hass: HomeAssistant, house) -> OnePage:
    return OnePage(hass, house["home"])


@pytest.fixture
async def visitor(hass_client_no_auth, page):
    return await hass_client_no_auth()


async def _data(page, visitor, language: str = "en") -> dict[str, Any]:
    response = await visitor.get(f"{BASE}/{page.running()['code']}/data?language={language}")
    assert response.status == 200
    return await response.json()


def _view(page, language: str = "en") -> list[dict[str, Any]]:
    return page.product.view(page.running()["options"], language)["entries"]


def _names(page) -> list[str]:
    return [one["name"] for one in _view(page)]


# ----- the fixed list ------------------------------------------------------------------------


@pytest.mark.parametrize("saved", [False, True])
async def test_the_answer_holds_only_the_fields_on_the_list(house, page, visitor, saved: bool) -> None:
    await page.start({"menu_id": house["menu"] if saved else None})
    data = await _data(page, visitor)
    assert set(data) == ANSWER
    assert len(data["entries"]) >= 4
    for entry in data["entries"]:
        assert set(entry) == ENTRY, entry["name"]
        assert all(isinstance(one, str) for one in (*entry["ingredients"], *entry["families"], *entry["occasions"]))


@pytest.mark.parametrize("saved", [False, True])
async def test_nothing_private_is_in_the_answer(house, page, visitor, saved: bool) -> None:
    """By what the household typed in each place there is. A drink it made is named, and nothing said of it."""
    await page.start({"menu_id": house["menu"] if saved else None})
    data = await _data(page, visitor)
    text = json.dumps({key: value for key, value in data.items() if key != "link"})
    assert SECRET.lower() not in text.lower()
    assert str(NUMBER) not in text and "1987" not in text
    # Whose ids: what is on the menu and its pictures, nobody else's.
    records = {one for part in house["store"].data.values() if isinstance(part, dict) for one in part if len(one) == 32}
    allowed = {house["own_version"], house["beer"], house["cover"], house["label"]} | (set() if saved else {house["wine"], house["cola"]})
    assert {one for one in records if one in text} == allowed


async def test_a_new_field_does_not_reach_guests(house, page, visitor) -> None:
    data = house["store"].data
    data["items"][house["beer"]]["bought_from"] = data["drinks"][house["own"]]["bought_from"] = SECRET
    await page.start({})
    assert SECRET not in json.dumps((await _data(page, visitor))["entries"])


async def test_the_answer_says_what_the_design_says(house, page, visitor) -> None:
    await page.start({"menu_id": house["menu"]})
    data = await _data(page, visitor)
    assert data["title"] == "Summer night"
    own, negroni, daiquiri, beer, water = data["entries"]
    assert [one["name"] for one in data["entries"]] == ["House drink", "Negroni", "Daiquiri", "Hop Garden", "Water"]
    assert (own["photo_id"], own["ingredients"], own["glass"]) == (None, ["gin"], "coupe")
    assert negroni["ingredients"] == ["gin", "Campari", "sweet vermouth"]
    assert (negroni["photo_id"], negroni["alcohol"], negroni["unavailable"]) == (house["cover"], True, False)
    assert isinstance(negroni["abv"], int) and 20 < negroni["abv"] < 30
    assert daiquiri["unavailable"] and "group" in daiquiri
    assert (beer["producer"], beer["style"], beer["abv"], beer["group"]) == ("A brewery", "IPA", 6.4, "beer")
    assert (water["id"], water["group"], water["alcohol"], water["abv"]) == ("water", "soft", False, None)


async def test_whatever_can_be_made(house, page, visitor) -> None:
    await page.start({})
    data = await _data(page, visitor)
    assert data["title"] == "Tonight's drinks"
    drinks = [one["name"] for one in data["entries"] if one["group"] == "drink"]
    assert "Negroni" in drinks and "Daiquiri" not in drinks
    assert drinks == sorted(drinks, key=str.casefold)
    assert not any(one["unavailable"] for one in data["entries"])
    assert [one["name"] for one in data["entries"] if one["group"] != "drink"] == ["Hop Garden", "House red", "Cola", "Water"]
    red = next(one for one in data["entries"] if one["name"] == "House red")
    assert (red["vintage"], red["alcohol"], red["glass"] is not None) == (2019, True, True)
    assert all(one["ways"] == [] for one in data["entries"])


async def test_guests_see_how_something_is_served_as_it_is(house, page, visitor) -> None:
    add = lambda **more: bars.add_item(house["store"].data, {"bar_id": None, "ingredient_id": "bourbon", **more}, U)  # noqa: E731
    add(label="Sunday best", unmixed=True)
    add(label="Winter dram", serve=True, ways=["neat"])
    add(label="For mixing")
    house["store"].async_changed()
    await page.start({})
    ways = {one["name"]: one["ways"] for one in (await _data(page, visitor))["entries"]}
    assert (ways["Sunday best"], ways["Winter dram"]) == (["neat", "water", "rocks"], ["neat"])
    assert "For mixing" not in ways


async def test_in_the_guests_own_language(house, page, visitor) -> None:
    await page.start({"menu_id": house["menu"]})
    swedish = await _data(page, visitor, "sv-FI")
    assert swedish["entries"][1]["ingredients"] == ["gin", "Campari", "söt vermouth"]
    # What the household wrote stays as it wrote it.
    assert (swedish["title"], swedish["entries"][0]["name"]) == ("Summer night", "House drink")
    await page.start({})
    assert (await _data(page, visitor, "sv"))["title"] == "Kvällens drinkar"
    assert (await _data(page, visitor, "xx"))["title"] == "Tonight's drinks"


async def test_a_swap_is_told_as_what_stands_in(house, page) -> None:
    """The house has no bourbon, and says that rye does for it."""
    bars.set_swaps(house["store"].data, "bourbon", ["rye_whiskey"])
    house["store"].async_changed()
    await page.start({})
    shown = {one["name"]: one["ingredients"] for one in _view(page)}
    assert shown["Boulevardier"] == ["rye whiskey", "Campari", "sweet vermouth"]


# ----- what is on it ---------------------------------------------------------------------------


async def test_what_runs_out_is_marked_or_drops_off(house, page) -> None:
    data = house["store"].data
    await page.start({"menu_id": house["menu"]})
    assert [one["unavailable"] for one in _view(page)] == [False, False, True, False, False]
    data["items"][house["campari"]]["status"] = data["items"][house["beer"]]["status"] = "out"
    house["store"].async_changed()
    assert [one["unavailable"] for one in _view(page)] == [False, True, True, True, False]
    await page.start({"menu_id": house["menu"], "drop": True})
    assert _names(page) == ["House drink", "Water"]


async def test_left_out_groups(house, page) -> None:
    await page.start({"menu_id": house["menu"], "leave_out": ["beer", "water"]})
    assert _names(page) == ["House drink", "Negroni", "Daiquiri"]
    await page.start({"leave_out": ["wine", "soft"]})
    assert {one["group"] for one in _view(page)} == {"drink", "beer"}


async def test_not_on_the_guest_menu(house, page, visitor) -> None:
    await page.start({"menu_id": house["menu"]})
    code = page.running()["code"]
    assert (await visitor.get(f"{BASE}/{code}/photo/{house['cover']}")).status == 200
    menus.set_off_menu(house["store"].data, "negroni", True)
    house["store"].data["items"][house["beer"]]["off_menu"] = True
    assert _names(page) == ["House drink", "Daiquiri", "Water"]
    # Their pictures go with them.
    for photo_id in (house["cover"], house["label"]):
        assert (await visitor.get(f"{BASE}/{code}/photo/{photo_id}")).status == 404


async def test_guests_go_by_what_the_household_says_of_a_drink(house, page) -> None:
    await page.start({"menu_id": house["menu"]})
    negroni = lambda: next(one for one in _view(page) if one["name"] == "Negroni")["occasions"]  # noqa: E731
    assert negroni() == ["before_dinner"]
    recipes.set_occasions(house["store"].data, "negroni", ["after_dinner"])
    assert negroni() == ["after_dinner"]


async def test_a_deleted_menu_leaves_an_empty_page(house, page, visitor) -> None:
    data = house["store"].data
    await page.start({"menu_id": house["menu"]})
    menus.delete(data, house["menu"])
    assert (await _data(page, visitor))["entries"] == []
    assert page.running()


async def _start(client, **options: Any) -> dict[str, Any]:
    await client.send_json_auto_id({"type": "swizzle/guest_page/start", "options": options})
    return await client.receive_json()


@pytest.mark.parametrize(
    ("options", "key"),
    [
        ({"bar_id": "nope"}, "not_found"),
        ({"menu_id": "nope"}, "not_found"),
        ({"leave_out": ["drink"]}, "guest_options"),
        ({"show_notes": True}, "guest_options"),
    ],
)
async def test_choices_that_cant_be(hass_ws_client, page, options, key) -> None:
    reply = await _start(await hass_ws_client(), **options)
    assert reply["error"]["translation_key"] == key
    assert page.running() is None


async def test_a_bar_that_is_put_away_has_no_page(house, hass_ws_client, page) -> None:
    house["store"].data["bars"][house["home"]]["away"] = True
    reply = await _start(await hass_ws_client(), bar_id=house["home"])
    assert reply["error"]["translation_key"] == "bar_away"


async def test_one_bar_is_always_said(house, page) -> None:
    await page.start({})
    assert page.running()["options"] == {
        "bar_id": house["home"], "menu_id": None, "leave_out": [], "drop": False, "cold": False, "orders": False, "blind": False, "vitola": False,
    }  # fmt: skip


# ----- pictures -----------------------------------------------------------------------------------


async def test_only_the_small_picture_of_what_is_on_the_menu(house, page, visitor) -> None:
    await page.start({"menu_id": house["menu"]})
    code = page.running()["code"]
    folder: Path = photos.directory(house["store"].hass)
    photo = house["store"].data["photos"][house["cover"]]
    response = await visitor.get(f"{BASE}/{code}/photo/{house['cover']}")
    body = await response.read()
    assert response.status == 200 and response.headers["Cache-Control"] == "no-store"
    assert body == (folder / photo["thumb"]).read_bytes()

    # One of an evening, and ways to ask for the full size.
    for photo_id in (house["night"], "nope", photo["file"], photo["thumb"]):
        assert (await visitor.get(f"{BASE}/{code}/photo/{photo_id}")).status == 404, photo_id
    assert (await visitor.get(f"{BASE}/{code}/photo/{house['cover']}/full")).status == 404
    # Where the panel gets the same picture still wants a login.
    assert (await visitor.get(f"{photos.URL}/{house['cover']}/thumb")).status == 401

    photo["thumb"] = "../../configuration.yaml"
    assert (await visitor.get(f"{BASE}/{code}/photo/{house['cover']}")).status == 404
    await page.end()
    assert (await visitor.get(f"{BASE}/{code}/photo/{house['label']}")).status == 404


async def test_the_picture_is_the_one_the_panel_shows(house) -> None:
    """The rule of SPEC §4, as in `Cookbook.cover`."""
    store, data = house["store"], house["store"].data
    line = {"ingredient_id": "gin", "amount": 4, "unit": "cl"}
    mine = recipes.add_version(data, "negroni", {"name": "Mine", "glass": "rocks", "lines": [line]}, U)["id"]
    # Another version than the house's: its own photo, else the classic's, else the drink's.
    assert recipes.cover(data, mine) == house["cover"]
    classic = _photo(store, ("version", "negroni.classic"))
    assert recipes.cover(data, mine) == classic
    own = _photo(store, ("version", mine))
    assert recipes.cover(data, mine) == own
    # The house's has its own first as well, and the drink's after that.
    assert recipes.cover(data, "negroni.classic") == classic
    photos.put(data, "version", mine, [], U)
    data["drink_overrides"]["negroni"]["house_version_id"] = mine
    assert recipes.cover(data, mine) == house["cover"]
    photos.put(data, "drink", "negroni", [], U)
    assert recipes.cover(data, mine) == classic
    assert recipes.cover(data, "daiquiri.classic") is None


async def test_a_studio_picture_goes_through_the_guest_address(house, page, visitor) -> None:
    """SPEC §4d: where there is no photo, and only for what is in this view."""
    await page.start({"menu_id": house["menu"]})
    code = page.running()["code"]
    pictures = {one["name"]: one["photo_id"] for one in (await _data(page, visitor))["entries"]}
    # The household's photo wins, and a drink of its own has none.
    assert pictures == {
        "House drink": None, "Negroni": house["cover"], "Daiquiri": "studio-daiquiri", "Hop Garden": house["label"], "Water": "ingredient-water",
    }  # fmt: skip
    response = await visitor.get(f"{BASE}/{code}/photo/studio-daiquiri")
    assert (response.status, response.content_type, response.headers["Cache-Control"]) == (200, "image/webp", "no-store")
    assert await response.read() == (catalog.STUDIO_DIR / "daiquiri.webp").read_bytes()
    # Others that are there: of a drink with a photo, and of one that isn't on the menu.
    assert {"negroni", "mojito"} <= catalog.STUDIO_PICTURES
    for photo_id in ("studio-negroni", "studio-mojito", "daiquiri", "studio-", "studio-daiquiri.webp"):
        assert (await visitor.get(f"{BASE}/{code}/photo/{photo_id}")).status == 404, photo_id
    # The way to the large one, which Home Assistant itself refuses in an address.
    assert page.product.photo(page.running()["options"], "studio-../daiquiri") is None

    photos.put(house["store"].data, "drink", "negroni", [], U)
    assert (await visitor.get(f"{BASE}/{code}/photo/studio-negroni")).status == 200
    await page.end()
    assert (await visitor.get(f"{BASE}/{code}/photo/studio-daiquiri")).status == 404


async def test_what_is_served_as_it_is_has_its_ingredients_picture(house, page, visitor) -> None:
    """SPEC §4c: after the item's own photo and that of what it is, and only for what is in this view."""
    store = house["store"]
    data = store.data
    await page.start({})
    code = page.running()["code"]

    def shown() -> dict[str, str | None]:
        return {one["name"]: one["photo_id"] for one in _view(page) if one["group"] != "drink"}

    assert shown() == {
        "Hop Garden": house["label"], "House red": "ingredient-red_wine", "Cola": "ingredient-cola", "Water": "ingredient-water",
    }  # fmt: skip
    response = await visitor.get(f"{BASE}/{code}/photo/ingredient-red_wine")
    assert (response.status, response.content_type) == (200, "image/webp")
    assert await response.read() == (catalog.INGREDIENT_DIR / "red_wine.webp").read_bytes()
    # Of a beer with a photo of its own, of what isn't served, and no way to another folder.
    for photo_id in ("ingredient-beer", "ingredient-gin", "red_wine", "ingredient-", "ingredient-red_wine.webp", "studio-red_wine"):
        assert (await visitor.get(f"{BASE}/{code}/photo/{photo_id}")).status == 404, photo_id
    assert page.product.photo(page.running()["options"], "ingredient-../red_wine") is None

    # One of the household's own, first without anything above it and then with a photo.
    own = bars.save_ingredient(data, {"name": "Fog", "kind": "beer_cider", "parent_id": None}, None, U)["id"]
    data["items"][house["beer"]] |= {"ingredient_id": own, "photo_ids": []}
    store.async_changed()
    assert shown()["Hop Garden"] is None
    photo = _photo(store, ("ingredient", own))
    assert shown()["Hop Garden"] == photo
    assert (await visitor.get(f"{BASE}/{code}/photo/{photo}")).status == 200


# ----- the card, exports and restores -----------------------------------------------------------------


async def test_the_card_gets_the_same_menu_without_a_page(house, hass_ws_client, page) -> None:
    client = await hass_ws_client()
    await client.send_json_auto_id(
        {"type": "swizzle/guest_page/view", "options": {"menu_id": house["menu"]}, "language": "sv"}
    )
    view = (await client.receive_json())["result"]
    assert set(view) == ANSWER - {"link", "other"}
    assert len(view["entries"]) == 5
    assert page.running() is None


async def test_no_file_holds_the_page_or_its_setting(house, page) -> None:
    data = house["store"].data
    data["settings"]["guest_remote"] = True
    await page.start({})
    made = outgoing.backup(data, {}, "1", dt_util.utcnow())
    assert "guest_pages" not in made["data"] and "guest_remote" not in made["data"]["settings"]
    assert page.running()["code"] not in json.dumps(made, default=str)


async def test_what_is_added_later_is_on_it_too(house, page, freezer) -> None:
    """The page asks for what is there now, not for what was there when it started."""
    await page.start({})
    data = house["store"].data
    freezer.tick(timedelta(hours=1))
    recipes.add_drink(
        data,
        {"name": "Added later"},
        {"name": "First", "glass": "coupe", "lines": [{"ingredient_id": "gin", "amount": 4, "unit": "cl"}]},
        U,
    )
    house["store"].async_changed()
    assert "Added later" in _names(page)


# ----- plain facts for Vitola's picker (SPEC §7b) ------------------------------------------------

# A promise, like that of `what_can_i_make` (SPEC §8c): added to, never renamed.
FACT = {"type", "name", "group", "families", "style", "base", "abv", "alcohol"}


async def test_the_facts_are_of_what_can_be_had_on_the_live_menu(house, page) -> None:
    assert page.facts() == []  # nothing is on
    await page.start({"menu_id": house["menu"], "leave_out": ["soft"]})
    facts = page.facts("en")
    assert all(set(one) == FACT for one in facts)
    # Not the Daiquiri, which can't be made, nor the water, which the host left out.
    assert [(one["type"], one["name"]) for one in facts] == [("drink", "House drink"), ("drink", "Negroni"), ("served", "Hop Garden")]
    negroni, beer = facts[1:]
    assert negroni["base"] == ["spirit", "gin"] or negroni["base"][-1] == "gin"
    assert (negroni["group"], negroni["alcohol"], negroni["style"]) == ("drink", True, None) and negroni["families"]
    assert (beer["group"], beer["style"], beer["abv"], beer["base"][-1]) == ("beer", "IPA", 6.4, "ipa")
    assert SECRET not in json.dumps(facts)
    await page.end()
    assert page.facts() == []


async def test_the_facts_mean_what_they_do_elsewhere(house, page, hass) -> None:
    """The fields it shares with `what_can_i_make` say the same of the same thing."""
    await page.start({})
    answer = await hass.services.async_call("swizzle", "what_can_i_make", {}, blocking=True, return_response=True)
    there = {(one["type"], one["name"]): one for one in next(value for value in answer.values() if isinstance(value, list))}
    facts = page.facts("en")
    assert {"House drink", "Negroni", "Hop Garden", "Cola", "Water"} <= {one["name"] for one in facts}
    for one in facts:
        same = there[(one["type"], one["name"])]
        for key in ("families", "base", "abv", "alcohol"):
            assert one[key] == same[key], (one["name"], key)


async def test_what_is_saved_is_in_no_fact(house, page) -> None:
    house["store"].data["items"][house["beer"]]["off_menu"] = True
    house["store"].async_changed()
    await page.start({})
    assert "Hop Garden" not in [one["name"] for one in page.facts("en")]
