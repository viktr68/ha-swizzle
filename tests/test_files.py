"""Export and import (SPEC §11a), who may only look, and the freshness commands (SPEC §6b, §10)."""

from __future__ import annotations

from collections.abc import Callable
from copy import deepcopy
from datetime import UTC, datetime, timedelta
from io import BytesIO
import json
from pathlib import Path
from typing import Any
import zipfile

from PIL import Image
import pytest
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from homeassistant.components.http.auth import async_sign_path
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.swizzle import bars, blinds, catalog, evenings, filed, incoming, menus, outgoing, photos, pours, recipes, wants
from custom_components.swizzle.const import COLLECTIONS, STORAGE_MINOR_VERSION
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data, upgrade

NOW = datetime(2026, 12, 30, 12, tzinfo=UTC)
OLD = json.loads((Path(__file__).parent / "fixtures" / "store_phase_5.json").read_text(encoding="utf-8"))
GUESTS = {"a-bar": {"code": "secret", "options": {}, "remote": True}}


@pytest.fixture(autouse=True)
def own_folder(hass: HomeAssistant, tmp_path: Path) -> Path:
    hass.config.config_dir = str(tmp_path)
    return tmp_path


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


@pytest.fixture
def full() -> dict[str, Any]:
    """The home that Phase 5 wrote, as it is after the upgrade."""
    return upgrade(deepcopy(OLD["data"]), OLD["minor_version"])


def _backup(data: dict[str, Any], **names: str) -> dict[str, Any]:
    return json.loads(json.dumps(outgoing.backup(data, names, "0.5.0", NOW)))


def _fresh() -> dict[str, Any]:
    data = empty_data()
    bars.ensure_start(data, "en")
    return data


def _merge(data, doc, **more: Any) -> tuple[dict[str, Any], dict[str, Any], set[str]]:
    given, _ = filed.backup(doc)
    all_photos = frozenset(OLD["data"]["photos"])
    return incoming.merge(data, given, language="en", **{"photo_ids": all_photos, **more})


def _refused(call: Callable[[], Any]) -> str:
    with pytest.raises(SwizzleError) as err:
        call()
    return err.value.key


# --- A backup, there and back -------------------------------------------------------------


def test_a_backup_put_into_an_empty_swizzle_is_the_same_home(full) -> None:
    doc = _backup(full, **{"user-1": "Robin"})
    assert (doc["format"], doc["kind"], doc["minor_version"]) == ("swizzle", "backup", STORAGE_MINOR_VERSION)
    assert doc["people"] == {"user-1": "Robin"} and "photos" not in doc["data"]
    new, report, wanted = _merge(_fresh(), doc, users=[{"id": "user-3", "name": "Kim", "admin": False}])
    assert report["empty"] and report["read_only"] == ["Kim"]
    assert wanted == set(full["photos"])
    for name in empty_data():
        if name == "photos":
            continue
        assert new[name] == full[name], name


def test_every_collection_is_in_a_backup() -> None:
    """A new part of the store has to be told of here too, or it would be left behind."""
    assert set(filed.RECORDS) == set(COLLECTIONS) - {"photos"}


def test_the_same_backup_twice_changes_nothing(full) -> None:
    new, report, wanted = _merge(full, _backup(full))
    assert new == full and not wanted
    assert not any(one["count"] for how in ("new", "differs") for one in report[how].values())
    assert report["here"]["items"]["count"] == len(full["items"])
    assert (report["places"], report["favourites"], report["settings"], report["read_only"]) == ([], 0, [], [])


def test_what_is_here_stays_unless_the_files_is_asked_for(full) -> None:
    doc = _backup(full)
    gin = next(one for one in full["items"].values() if one["label"] == "Tanqueray")
    gin["label"], gin["notes"] = "Changed here", "Mine"
    gone = next(one for one in full["items"].values() if one["ingredient_id"] == "lager")
    del full["items"][gone["id"]]
    mine = bars.add_item(full, {"bar_id": None, "ingredient_id": "cola"}, None)
    full["settings"]["units"] = "oz"
    before = deepcopy(full)

    new, report, _ = _merge(full, doc)
    assert full == before  # looking changes nothing
    assert report["new"]["items"] == {"count": 1, "names": ["Lager"]}
    assert report["differs"]["items"] == {"count": 1, "names": ["Tanqueray"]}
    assert report["settings"] == ["units"]
    assert (new["items"][gin["id"]]["label"], new["settings"]["units"]) == ("Changed here", "oz")
    assert new["items"][gone["id"]] == gone and mine["id"] in new["items"]

    new, _, _ = _merge(full, doc, theirs=True)
    assert (new["items"][gin["id"]]["label"], new["items"][gin["id"]]["notes"]) == ("Tanqueray", None)
    assert new["settings"]["units"] == "cl" and mine["id"] in new["items"]


def test_ratings_favourites_and_photos_are_only_added_to(full) -> None:
    doc = _backup(full)
    pour = next(one for one in full["pours"].values() if one["ratings"])
    who, stars = next(iter(pour["ratings"].items()))
    other = 1 if stars != 1 else 2
    pour["ratings"] = {who: other, "me": 5}
    item = next(one for one in full["items"].values() if one["photo_ids"])
    item["photo_ids"] = ["mine"]
    full["photos"]["mine"] = {"id": "mine"}
    negroni = full["favourites"]["user-1"][0]
    full["favourites"]["user-1"] = ["mojito.classic"]
    new, report, _ = _merge(full, doc, theirs=True)
    theirs = next(one for one in doc["data"]["pours"].values() if one["id"] == pour["id"])["ratings"]
    assert new["pours"][pour["id"]]["ratings"] == {**theirs, who: other, "me": 5}
    assert len(new["items"][item["id"]]["photo_ids"]) == 2 and "mine" in new["items"][item["id"]]["photo_ids"]
    assert new["favourites"]["user-1"][0] == "mojito.classic" and negroni in new["favourites"]["user-1"]
    assert report["favourites"] == 2


def test_who_is_who(full) -> None:
    people = {"user-1": "here-1", "user-2": "here-1"}
    new, _, _ = _merge(_fresh(), _backup(full), people=people)
    text = json.dumps(new)
    assert "user-1" not in text and "user-2" not in text and "here-1" in text
    assert set(new["favourites"]["here-1"]) == {one for ids in full["favourites"].values() for one in ids}


def test_nobody_is_let_loose_and_no_admin_is_held(full) -> None:
    home = _fresh()
    home["settings"]["read_only_users"] = ["child"]
    users = [{"id": "child", "name": "C", "admin": False}, {"id": "user-3", "name": "Boss", "admin": True}]
    for theirs in (False, True):
        new, report, _ = _merge(home, _backup(full), users=users, theirs=theirs)
        assert (new["settings"]["read_only_users"], report["read_only"]) == (["child"], [])


def test_places_by_the_same_name_are_the_same_place(full) -> None:
    home = _fresh()
    bars.add_item(home, {"bar_id": None, "ingredient_id": "cola"}, None)  # no longer empty
    full["settings"]["locations"].append({"id": "x1", "name": "Behind the piano"})
    new, report, _ = _merge(home, _backup(full))
    assert [one["name"] for one in new["settings"]["locations"]] == ["Shelf", "Fridge", "Freezer", "Behind the piano"]
    assert report["places"] == ["Behind the piano"] and len(new["bars"]) == 4
    ids = {one["id"] for one in new["settings"]["locations"]}
    assert all(one["location"] in ids for one in new["items"].values() if one["location"])


def test_a_drink_is_wanted_once(full) -> None:
    home = _fresh()
    mine = wants.add(home, {"drink_id": "mai_tai"}, "me")
    new, _, _ = _merge(home, _backup(full))
    assert [one["id"] for one in new["wants"].values() if one["drink_id"] == "mai_tai"] == [mine["id"]]


def test_a_photo_that_is_not_in_the_file_is_left_out(full) -> None:
    new, report, wanted = _merge(_fresh(), _backup(full), photo_ids=frozenset())
    assert report["photos"] == {"new": 0, "missing": len(full["photos"])} and not wanted
    assert not any(one["photo_ids"] for one in (*new["items"].values(), *new["drinks"].values(), *new["pours"].values()))


def test_an_older_file_goes_through_the_steps_of_the_store() -> None:
    doc = {**_backup(upgrade(deepcopy(OLD["data"]), 6)), "minor_version": 6, "data": deepcopy(OLD["data"])}
    new, _, _ = _merge(_fresh(), doc)
    assert all(one["not_first"] is False for one in new["items"].values())
    assert all(one["flavoured"] is False for one in new["ingredients"].values())


# --- What is refused ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("change", "key"),
    [
        (lambda d: d.update(format="vitola"), "import_not_ours"),
        (lambda d: d.update(kind="menu"), "import_not_ours"),
        (lambda d: d.update(minor_version=STORAGE_MINOR_VERSION + 1), "import_newer"),
        (lambda d: d.update(version=2), "import_newer"),
        (lambda d: d.update(version="1"), "import_damaged"),
        (lambda d: d.update(minor_version=True), "import_damaged"),
        (lambda d: d.update(data=[]), "import_damaged"),
        (lambda d: d["data"].update(items=[]), "import_damaged"),
        (lambda d: d["data"]["items"].update(x="y"), "import_damaged"),
        (lambda d: d["data"].update(bars={}), "import_damaged"),
        (lambda d: next(iter(d["data"]["items"].values())).update(status="gone"), "import_damaged"),
        (lambda d: next(iter(d["data"]["items"].values())).update(id="../../etc"), "import_damaged"),
        (lambda d: next(iter(d["data"]["items"].values())).update(bar_id="nope"), "import_damaged"),
        (lambda d: next(iter(d["data"]["items"].values())).update(location="nope"), "import_damaged"),
        (lambda d: next(iter(d["data"]["items"].values())).update(ingredient_id="moon_dust"), "import_unknown_ingredient"),
        (lambda d: next(iter(d["data"]["versions"].values())).update(drink_id="nope"), "import_damaged"),
        (lambda d: next(iter(d["data"]["pours"].values())).update(ratings={"user-1": 77}), "import_damaged"),
        (lambda d: d["data"]["ingredients"].update(gin={**next(iter(d["data"]["ingredients"].values())), "id": "gin"}), "import_damaged"),
        (lambda d: [one.update(parent_id=one["id"]) for one in d["data"]["ingredients"].values()], "import_damaged"),
        (lambda d: d["data"]["settings"].update(shopping_list="light.lamp"), "import_damaged"),
        (lambda d: d.update(people={"user-1": 5}), "import_damaged"),
    ],
)
def test_a_wrong_file_is_refused_whole(full, change, key: str) -> None:
    doc = _backup(full)
    change(doc)

    def read() -> None:
        filed.header(doc)
        filed.backup(doc)

    assert _refused(read) == key


def test_what_is_not_known_is_not_taken_in(full) -> None:
    doc = _backup(full)
    doc["data"]["settings"]["guest"] = {"code": "secret"}
    doc["data"]["guest_pages"] = {"x": {}}
    next(iter(doc["data"]["items"].values()))["html"] = "<b>"
    new, _, _ = _merge(_fresh(), doc)
    assert set(new) == set(empty_data())
    assert not [one for one in ("secret", "<b>") if one in json.dumps(new)]


def test_the_guest_page_is_never_in_a_backup(full) -> None:
    full["guest_pages"] = GUESTS
    full["settings"]["guest_remote"] = True
    text = json.dumps(_backup(full))
    assert not [one for one in ("secret", "guest_pages", "guest_remote") if one in text]


def test_putting_a_backup_back_ends_every_guest_page(full) -> None:
    """And one that somebody wrote into the file starts none."""
    doc = _backup(full)
    doc["data"] |= {"guest_pages": GUESTS}
    doc["data"]["settings"]["guest_remote"] = True
    full["guest_pages"], full["settings"]["guest_remote"] = GUESTS, True
    for home in (full, _fresh()):
        for theirs in (False, True):
            new, _, _ = _merge(home, doc, theirs=theirs)
            assert new["guest_pages"] == {} and "guest_remote" not in new["settings"]


def test_links_to_tags_stay_with_the_home(full) -> None:
    """They are for the tags of this Home Assistant: not in a file, not taken from one, and not lost."""
    item = next(iter(full["items"]))
    links = {"tag-1": {"kind": "item", "id": item, "notify": True}}
    full["tag_links"] = links
    doc = _backup(full)
    assert "tag_links" not in doc["data"]
    doc["data"]["tag_links"] = {"tag-2": {"kind": "item", "id": item, "notify": True}}
    assert _merge(full, doc, theirs=True)[0]["tag_links"] == links
    assert _merge(_fresh(), doc)[0]["tag_links"] == {}


def test_what_is_on_the_to_do_list_stays_with_the_home(full) -> None:
    """The entries are those of a list in this Home Assistant."""
    entries = {"e1": {"id": "e1", "list": "todo.groceries", "uid": "1", "text": "Limes"}}
    full["list_entries"] = entries
    doc = _backup(full)
    assert "list_entries" not in doc["data"]
    doc["data"]["list_entries"] = {"e2": {"id": "e2"}}
    assert _merge(full, doc, theirs=True)[0]["list_entries"] == entries
    assert _merge(_fresh(), doc)[0]["list_entries"] == {}


def test_menus_and_evenings_go_along(full) -> None:
    bar = next(iter(full["bars"]))
    beer = next(one for one in full["items"].values() if one["serve"])
    entries = [{"version_id": "negroni.classic"}, {"item_id": beer["id"]}, {"ingredient_id": "water"}]
    menu = menus.save(full, {"name": "Summer", "entries": entries, "bar_id": bar, "only_makeable": True}, None, "user-1")
    values = {"bar_id": bar, "menu_id": menu["id"], "started_at": (NOW - timedelta(hours=3)).isoformat()}
    evening = evenings.save(full, {**values, "ended_at": NOW.isoformat()}, None, "user-1", NOW)
    pour = pours.log(full, {"bar_id": bar, "version_id": "negroni.classic", "made_on": (NOW - timedelta(hours=1)).isoformat()}, "user-1", NOW)
    assert pour["evening_id"] == evening["id"]
    menus.set_off_menu(full, "daiquiri", True)
    recipes.set_occasions(full, "negroni", ["winter"])
    recipes.set_occasions(full, "bellini", [])
    recipes.set_origins(full, "mimosa", ["FR"])
    doc = _backup(full)
    new, report, _ = _merge(_fresh(), doc)
    assert [new[name] for name in ("menus", "evenings", "pours", "drink_overrides")] == [
        full[name] for name in ("menus", "evenings", "pours", "drink_overrides")
    ]
    assert report["new"]["menus"] == {"count": 1, "names": ["Summer"]}
    assert report["new"]["evenings"] == {"count": 1, "names": ["2026-12-30"]}


@pytest.mark.parametrize(
    "change",
    [
        lambda d, m, e: m["entries"].append({"version_id": "nope"}),
        lambda d, m, e: m["entries"].append({"item_id": "nope"}),
        lambda d, m, e: m["entries"].append({"ingredient_id": "gin"}),
        lambda d, m, e: m["entries"].append({}),
        lambda d, m, e: m["entries"].append({"version_id": "negroni.classic", "ingredient_id": "water"}),
        lambda d, m, e: m.update(bar_id="nope"),
        lambda d, m, e: m.update(bar_id=5),
        lambda d, m, e: e.update(menu_id="nope"),
        lambda d, m, e: e.update(bar_id="nope"),
        lambda d, m, e: e.update(ended_at=e["started_at"]),
        lambda d, m, e: next(iter(d["pours"].values())).update(evening_id="nope"),
    ],
)
def test_a_wrong_menu_or_evening_is_refused(full, change) -> None:
    menu = menus.save(full, {"name": "Summer"}, None, "user-1")
    evenings.save(full, {"bar_id": next(iter(full["bars"])), "menu_id": menu["id"]}, None, "user-1", NOW)
    data = _backup(full)["data"]
    change(data, *(next(iter(data[name].values())) for name in ("menus", "evenings")))
    doc = {**_backup(full), "data": data}
    assert _refused(lambda: filed.backup(doc)) == "import_damaged"


def _blind_test(data) -> dict[str, Any]:
    beer = next(one["id"] for one in data["items"].values() if one["serve"])
    other = bars.add_item(data, {"bar_id": None, "ingredient_id": "ipa", "serve": True}, "user-1")["id"]
    test = blinds.start(data, {"name": "Which?", "numbers": [{"item_id": beer}, {"item_id": other}]}, "user-1")
    blinds.score(data, test["id"], "user-2", [4.5, None])
    blinds.write_down(data, test["id"], "user-1", None, "Kim", [1, 2])
    return blinds.reveal(data, test["id"], "user-1", NOW)


def test_a_blind_test_goes_along_with_whose_scores_they_are(full) -> None:
    test = _blind_test(full)
    doc = _backup(full, **{"user-1": "Robin", "user-2": "Alex"})
    assert "user-2" in doc["people"]
    new, report, _ = _merge(_fresh(), doc, people={"user-2": "here"})
    assert new["blind_tests"][test["id"]] == {**test, "scores": {"here": [4.5, None]}}
    assert report["new"]["blind_tests"] == {"count": 1, "names": ["Which?"]}


@pytest.mark.parametrize(
    "change",
    [
        lambda t: t["numbers"].pop(),
        lambda t: t["numbers"][0].update(item_id="nope"),
        lambda t: t["numbers"][0].update(item_id=None),
        lambda t: t["numbers"][0].update(version_id="negroni.classic"),
        lambda t: t["numbers"][0].update(version_id="nope", item_id=None),
        lambda t: t["numbers"][0].update(drink_id="nope"),
        lambda t: t["numbers"][0].update(item_id=None, gone={"ingredient_id": "nope"}),
        lambda t: t["scores"].update({"user-2": [1]}),
        lambda t: t["scores"].update({"user-2": [1, 9]}),
        lambda t: t["guests"][0].update(scores=[1, 2, 3]),
        lambda t: t["guests"][0].update(id="../x"),
        lambda t: t.update(revealed_at="yesterday"),
        lambda t: t.update(bar_id="nope"),
    ],
)
def test_a_wrong_blind_test_is_refused(full, change) -> None:
    test = _blind_test(full)
    doc = _backup(full)
    change(doc["data"]["blind_tests"][test["id"]])
    assert _refused(lambda: filed.backup(doc)) in ("import_damaged", "import_unknown_ingredient")


@pytest.mark.parametrize("text", [b"", b"{", b"[]", b"null", b"\xff\xfe", b'{"format": NaN}', b"[" * 100_000])
def test_not_a_file_of_ours(text: bytes) -> None:
    assert _refused(lambda: incoming.read(BytesIO(text), "u", "en")) == "import_not_ours"


def _zip(**files: bytes) -> BytesIO:
    out = BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as packed:
        for name, content in files.items():
            packed.writestr(name.replace("__", "/").replace("_dot_", "."), content)
    return out


def test_zips_that_are_wrong(monkeypatch, full) -> None:
    text = json.dumps(_backup(full)).encode()
    assert _refused(lambda: incoming.read(_zip(other=b"x"), "u", "en")) == "import_not_ours"
    monkeypatch.setattr(incoming, "LARGEST_UNPACKED", 1000)
    assert _refused(lambda: incoming.read(_zip(swizzle_dot_json=text, big=b"0" * 2000), "u", "en")) == "import_too_big"
    monkeypatch.setattr(incoming, "LARGEST_UNPACKED", 10**9)
    monkeypatch.setattr(incoming, "LARGEST_JSON", 100)
    assert _refused(lambda: incoming.read(_zip(swizzle_dot_json=text), "u", "en")) == "import_too_big"
    assert _refused(lambda: incoming.read(BytesIO(text), "u", "en")) == "import_too_big"


# --- A recipe --------------------------------------------------------------------------------------


@pytest.fixture
def shared(full) -> tuple[dict[str, Any], str]:
    """A home with a drink that names a bottle, uses an ingredient of its own, and says a lot."""
    pepper = next(one["id"] for one in full["ingredients"].values() if one["name"] == "Pepper vodka")
    full["ingredients"][pepper]["photo_ids"] = ["bottle"]
    bottle = next(one["id"] for one in full["items"].values() if one["ingredient_id"] == pepper)
    lines = [
        {"ingredient_id": pepper, "amount": 45, "item_id": bottle, "note": "Ask Robin"},
        {"ingredient_id": "lime_juice", "amount": 20},
    ]
    first = {"name": "Mine", "glass": "coupe", "method": "shake", "lines": lines, "notes": "For Kim", "source": "Aunt Bo"}
    drink = recipes.add_drink(full, {"name": "Hot Lips"}, first, "user-1")
    version = recipes.house_version(full, drink["id"])["id"]
    template = next(iter(full["pours"].values()))
    full["pours"]["p"] = {**template, "id": "p", "version_id": version, "drink_id": drink["id"], "ratings": {"user-1": 4, "user-2": 5}, "for": "Sam"}
    return full, version


def _recipe(data, version: str, **ticks: bool) -> dict[str, Any]:
    return json.loads(json.dumps(outgoing.recipe(data, version, "en", "0.5.0", NOW, **ticks)))


def test_a_shared_recipe_says_nothing_of_anybody(shared) -> None:
    data, version = shared
    text = json.dumps(_recipe(data, version))
    said = [one for one in ("Robin", "Kim", "Bo", "Sam", "user-", "rating", "created", "photo") if one in text]
    assert not said and "Hot Lips" in text and "Pepper vodka" in text
    items = [one for one in (*data["items"], *data["bars"], *data["pours"]) if len(one) > 3 and one in text]
    assert not items

    ticked = _recipe(data, version, notes=True, source=True, rating=True)
    assert ticked["rating"] == {"average": 4.5, "count": 2}
    assert (ticked["versions"][0]["notes"], ticked["versions"][0]["source"]) == ("For Kim", "Aunt Bo")
    assert "user-" not in json.dumps(ticked)


def test_a_recipe_put_into_another_home(shared) -> None:
    data, version = shared
    doc = _recipe(data, version, notes=True, rating=True)
    doc["ingredients"][0]["photo_ids"] = ["theirs"]  # a file somebody made by hand
    given = filed.recipe(doc)
    home = _fresh()
    before = deepcopy(home)
    new, report = incoming.add_recipe(home, given, "me")
    assert home == before
    assert (report["new_drink"], report["ingredients"], report["rating"]) == (True, ["Pepper vodka"], {"average": 4.5, "count": 2})
    drink = new["drinks"][report["opens"]["drink_id"]]
    made = recipes.house_version(new, drink["id"])
    assert (drink["name"], drink["created_by"], made["notes"], made["lines"][0]["item_id"]) == ("Hot Lips", "me", "For Kim", None)
    own = new["ingredients"][made["lines"][0]["ingredient_id"]]
    assert (own["name"], own["parent_id"], own["created_by"]) == ("Pepper vodka", "vodka", "me")
    assert (own["photo_ids"], own["substitutes"]) == ([], [])
    assert not new["pours"] and "4.5" not in json.dumps(new)
    # It holds together as a store does.
    filed.backup(_backup(new))

    # Again: nothing is added.
    again, report = incoming.add_recipe(new, given, "me")
    assert again == new and report["versions"] == [{"name": "Mine", "new": False}]
    # Changed since: one more version.
    changed = deepcopy(given)
    changed["versions"][0]["lines"][0]["amount"] = 50
    more, report = incoming.add_recipe(new, changed, "me")
    assert (len(more["versions"]), len(more["drinks"]), report["new_drink"]) == (2, 1, False)
    filed.backup(_backup(more))


def test_an_ingredient_that_is_here_by_name_is_used(shared) -> None:
    data, version = shared
    home = _fresh()
    mine = bars.save_ingredient(home, {"name": "pepper VODKA", "parent_id": "vodka", "kind": None}, None, None)["id"]
    new, report = incoming.add_recipe(home, filed.recipe(_recipe(data, version)), None)
    assert (list(new["ingredients"]), report["ingredients"]) == ([mine], [])
    assert recipes.house_version(new, report["opens"]["drink_id"])["lines"][0]["ingredient_id"] == mine


def test_a_built_in_drink_is_known_and_an_unknown_one_becomes_ones_own() -> None:
    home = _fresh()
    doc = _recipe(home, "negroni.classic")
    new, report = incoming.add_recipe(home, filed.recipe(doc), None)
    assert new == home and report["opens"] == {"drink_id": "negroni", "version_id": "negroni.classic"}
    # From a newer Swizzle, that has a drink built in which this one doesn't.
    doc["drink"] |= {"id": "future_fizz", "name": "Future Fizz"}
    doc["versions"][0]["id"] = "future_fizz.classic"
    new, report = incoming.add_recipe(home, filed.recipe(doc), None)
    assert list(new["drinks"]) == [report["opens"]["drink_id"]] and "future_fizz" not in new["drinks"]
    again, _ = incoming.add_recipe(new, filed.recipe(doc), None)
    assert len(again["drinks"]) == len(again["versions"]) == 1
    doc["versions"][0]["lines"][0]["ingredient_id"] = "moon_dust"
    with pytest.raises(SwizzleError) as err:
        filed.recipe(doc)
    assert (err.value.key, err.value.placeholders) == ("import_unknown_ingredient", {"name": "moon_dust"})


@pytest.mark.parametrize("drink_id", list(catalog.DRINKS))
def test_every_built_in_drink_can_be_shared(drink_id: str) -> None:
    home = _fresh()
    version = recipes.house_version(home, drink_id)["id"]
    given = filed.recipe(_recipe(home, version, every=True, notes=True, source=True))
    assert incoming.add_recipe(home, given, None)[0] == home


# --- Over HTTP and the websocket -----------------------------------------------------------------------


def _sender(client) -> Any:
    async def send(command: str, **values: Any) -> dict[str, Any]:
        await client.send_json_auto_id({"type": f"swizzle/{command}", **values})
        return await client.receive_json()

    return send


@pytest.fixture
async def member(hass: HomeAssistant, hass_admin_user, store) -> Any:
    return await hass.auth.async_create_user("Member")


@pytest.fixture
async def member_token(hass: HomeAssistant, member) -> str:
    refresh = await hass.auth.async_create_refresh_token(member, "https://example.com/app")
    return hass.auth.async_create_access_token(refresh)


@pytest.fixture
async def admin(hass, hass_ws_client, store) -> Any:
    return _sender(await hass_ws_client(hass))


@pytest.fixture
async def guest(hass, hass_ws_client, member_token) -> Any:
    return _sender(await hass_ws_client(hass, member_token))


async def _ok(reply: Any) -> Any:
    reply = await reply
    assert reply["success"], reply
    return reply["result"]


async def _key(reply: Any) -> str:
    reply = await reply
    assert not reply["success"]
    return reply["error"].get("translation_key") or reply["error"]["code"]


def _picture() -> bytes:
    out = BytesIO()
    Image.new("RGB", (40, 30), (200, 30, 30)).save(out, "JPEG")
    return out.getvalue()


async def test_the_whole_way_with_photos(hass, hass_client, admin, store, own_folder, hass_admin_user) -> None:
    client = await hass_client()
    kept = photos.keep(_picture(), photos.directory(hass))
    home = next(iter(store.data["bars"]))
    now = datetime.now(UTC).isoformat()  # one that is in use nowhere goes after a day
    store.data["photos"]["f" * 32] = {"id": "f" * 32, **kept, "placed": True, "created_at": now, "updated_at": now, "created_by": hass_admin_user.id}
    store.data["photos"]["e" * 32] = {**store.data["photos"]["f" * 32], "id": "e" * 32, "placed": False}
    gin = bars.add_item(store.data, {"bar_id": home, "ingredient_id": "gin", "photo_ids": ["f" * 32]}, hass_admin_user.id)
    store.async_changed()

    reply = await client.get(f"{outgoing.URL}/backup")
    assert (reply.status, reply.headers["Content-Type"]) == (200, "application/zip")
    assert reply.headers["Content-Disposition"].startswith('attachment; filename="swizzle-backup-')
    whole = await reply.read()
    with zipfile.ZipFile(BytesIO(whole)) as packed:
        assert packed.namelist() == ["swizzle.json", f"photos/{'f' * 32}.jpg"]
        assert json.loads(packed.read("swizzle.json"))["people"] == {hass_admin_user.id: hass_admin_user.name}
    bare = await (await client.get(f"{outgoing.URL}/backup?photos=0")).json(content_type=None)
    assert bare["data"]["items"][gin["id"]]["photo_ids"] == []

    # Everything goes, and comes back.
    before = deepcopy(store.data)
    store.data.clear()
    store.data.update(_fresh())
    store.async_changed()
    await hass.async_block_till_done()
    look = await (await client.post(incoming.URL, data=whole)).json()
    assert (look["kind"], look["empty"], look["new"]["items"]["names"], look["photos"]) == (
        "backup", True, ["Gin"], {"new": 1, "missing": 0},
    )
    assert store.data["items"] == {}  # only a look
    assert await _ok(admin("import/apply", token=look["token"])) == {"done": {"photos_missing": 0}}
    assert (store.data["items"], store.data["bars"]) == (before["items"], before["bars"])
    assert list(store.data["photos"]) == ["f" * 32]
    seen = await client.get(f"{photos.URL}/{'f' * 32}")
    assert seen.status == 200
    # The look is used up.
    assert await _key(admin("import/apply", token=look["token"])) == "import_gone"
    assert store.looks == {}


def test_photos_of_versions_go_along(full) -> None:
    own = next(iter(full["versions"].values()))
    own["photo_ids"] = ["p1"]
    full["version_overrides"]["negroni.classic"] = {"id": "negroni.classic", "photo_ids": ["p2"]}
    full["photos"] |= {one: {"id": one} for one in ("p1", "p2")}
    there = frozenset(full["photos"])
    new, report, wanted = _merge(_fresh(), _backup(full), photo_ids=there)
    assert (new["versions"], new["version_overrides"]) == (full["versions"], full["version_overrides"])
    assert {"p1", "p2"} <= wanted and any("Negroni: Classic" == one for one in report["new"]["changes"]["names"])
    assert _merge(full, _backup(full), photo_ids=there)[0] == full

    # With another photo here, both are kept when the file's is taken.
    here = deepcopy(full)
    here["version_overrides"]["negroni.classic"]["photo_ids"] = ["mine"]
    here["photos"]["mine"] = {"id": "mine"}
    assert _merge(here, _backup(full), photo_ids=there)[0]["version_overrides"] == here["version_overrides"]
    new, _, _ = _merge(here, _backup(full), photo_ids=there, theirs=True)
    assert set(new["version_overrides"]["negroni.classic"]["photo_ids"]) == {"mine", "p2"}

    # Without the photos nothing is left to say of a built-in version.
    bare = outgoing._without_photos(_backup(full))
    new, report, wanted = _merge(_fresh(), bare, photo_ids=frozenset())
    assert (new["version_overrides"], new["versions"][own["id"]]["photo_ids"], wanted) == ({}, [], set())
    new, report, _ = _merge(_fresh(), _backup(full), photo_ids=frozenset())
    assert new["version_overrides"] == {} and report["photos"]["missing"] == len(full["photos"])

    # A shared recipe has none, and what comes in by one starts without.
    shared = _recipe(full, own["id"])
    assert "photo" not in json.dumps(shared)
    new, _ = incoming.add_recipe(_fresh(), filed.recipe(shared), None)
    assert all(one["photo_ids"] == [] for one in new["versions"].values())

    lost = _backup(full)
    lost["data"]["version_overrides"]["nope.classic"] = {"id": "nope.classic", "photo_ids": ["p2"]}
    assert _refused(lambda: filed.backup(lost)) == "import_damaged"


def test_photos_of_own_ingredients_go_along(full) -> None:
    own = next(iter(full["ingredients"].values()))
    own["photo_ids"] = ["p1"]
    full["photos"]["p1"] = {"id": "p1"}
    new, _, wanted = _merge(_fresh(), _backup(full), photo_ids=frozenset(full["photos"]))
    assert "p1" in wanted and new["ingredients"] == full["ingredients"]


async def test_settings_never_chosen_are_in_the_file_too(hass, hass_client, admin, store, own_folder) -> None:
    """They depend on Home Assistant, so where the file ends up they could be something else."""
    client = await hass_client()
    whole = await (await client.get(f"{outgoing.URL}/backup?photos=0")).read()
    assert "units" not in store.data["settings"] and json.loads(whole)["data"]["settings"]["units"] == "ml"

    async def look() -> dict[str, Any]:
        return await (await client.post(incoming.URL, data=whole)).json()

    await _ok(admin("item/save", bar_id=None, ingredient_id="cola"))
    assert (await look())["settings"] == []  # it is the same, though nobody chose it
    await _ok(admin("settings/save", units="oz"))
    assert (found := await look())["settings"] == ["units"]
    await _ok(admin("import/apply", token=found["token"], theirs=True))
    assert store.settings["units"] == "ml"

    # Put back into an empty Swizzle where the same was chosen, it is still what the file says.
    store.data.clear()
    store.data.update(_fresh())
    store.data["settings"]["units"] = "oz"
    oz = json.loads(whole)
    oz["data"]["settings"]["units"] = "oz"
    whole = json.dumps(oz).encode()
    await _ok(admin("import/apply", token=(await look())["token"]))
    assert store.data["settings"]["units"] == "oz"


async def test_putting_a_backup_back_empties_what_guests_asked_for(hass_client, admin, store) -> None:
    """It ends the guest page, and the queue with the names in it goes with that (SPEC §7b)."""
    client = await hass_client()
    whole = await (await client.get(f"{outgoing.URL}/backup?photos=0")).read()
    store.orders.add(next(iter(store.data["bars"])), "v" * 22, "negroni.classic", "version_id", "Kim")
    look = await (await client.post(incoming.URL, data=whole)).json()
    assert store.orders.waiting()
    await _ok(admin("import/apply", token=look["token"]))
    assert not store.orders.waiting()


async def test_a_photo_that_is_no_photo_is_left_out(hass, hass_client, admin, store, full) -> None:
    photo_id = next(one["photo_ids"][0] for one in full["items"].values() if one["photo_ids"])
    whole = _zip(**{"swizzle_dot_json": json.dumps(_backup(full)).encode(), f"photos__{photo_id}_dot_jpg": b"<svg>"})
    look = await (await (await hass_client()).post(incoming.URL, data=whole.getvalue())).json()
    assert look["photos"] == {"new": 1, "missing": 1}
    assert look["people"] == []  # the file names nobody
    assert (await _ok(admin("import/apply", token=look["token"])))["done"]["photos_missing"] == 2
    assert store.data["photos"] == {} and len(store.data["items"]) == len(full["items"])


async def test_it_is_looked_at_again_when_something_changed(hass, hass_client, admin, store, full) -> None:
    client = await hass_client()
    look = await (await client.post(incoming.URL, data=json.dumps(_backup(full)).encode())).json()
    bars.add_item(store.data, {"bar_id": None, "ingredient_id": "cola"}, None)
    store.async_changed()
    again = (await _ok(admin("import/apply", token=look["token"])))["again"]
    assert (look["empty"], again["empty"], len(store.data["items"])) == (True, False, 1)
    await _ok(admin("import/apply", token=again["token"], people={"user-1": "nobody"}))
    assert len(store.data["items"]) == 1 + len(full["items"])
    # Nobody who isn't here can be somebody.
    assert "nobody" not in json.dumps(store.data)


async def test_a_look_is_forgotten(hass, hass_client, admin, store, full, freezer) -> None:
    client = await hass_client()
    text = json.dumps(_backup(full)).encode()
    first = await (await client.post(incoming.URL, data=text)).json()
    second = await (await client.post(incoming.URL, data=text)).json()
    assert list(store.looks) == [second["token"]]
    assert await _key(admin("import/apply", token=first["token"])) == "import_gone"
    freezer.tick(timedelta(seconds=incoming.KEPT_FOR + 1))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert store.looks == {} and store.data["items"] == {}


async def test_who_may_do_what_with_files(hass, hass_client, hass_client_no_auth, hass_admin_user, member, member_token, guest, admin, store, full) -> None:
    anybody, boss, stranger = await hass_client(member_token), await hass_client(), await hass_client_no_auth()
    backup, recipe = json.dumps(_backup(full)).encode(), json.dumps(_recipe(full, next(iter(full["versions"])))).encode()
    for path in (f"{outgoing.URL}/backup", f"{outgoing.URL}/recipe/negroni.classic"):
        assert (await stranger.get(path)).status == 401
    assert (await stranger.post(incoming.URL, data=backup)).status == 401
    # A signed address is as good as whoever signed it.
    for user, status in ((hass_admin_user, 200), (member, 403)):
        refresh = await hass.auth.async_create_refresh_token(user, "https://example.com/other")
        signed = async_sign_path(hass, f"{outgoing.URL}/backup", timedelta(minutes=1), refresh_token_id=refresh.id)
        assert (await stranger.get(signed)).status == status

    # A backup is for admins; a recipe for anybody who may change things.
    refused = await anybody.get(f"{outgoing.URL}/backup")
    assert (refused.status, (await refused.json())["translation_key"]) == (403, "admins_only")
    refused = await anybody.post(incoming.URL, data=backup)
    assert (refused.status, (await refused.json())["translation_key"]) == (403, "admins_only")
    assert store.looks == {}
    look = await (await anybody.post(incoming.URL, data=recipe)).json()
    assert look["kind"] == "recipe" and "opens" not in look
    assert await _key(admin("import/apply", token=look["token"])) == "import_gone"  # somebody else's
    opened = (await _ok(guest("import/apply", token=look["token"])))["done"]
    assert opened["version_id"] in {**store.data["versions"], **catalog.VERSIONS}

    store.data["settings"]["read_only_users"] = [member.id]
    refused = await anybody.post(incoming.URL, data=recipe)
    assert (refused.status, (await refused.json())["translation_key"]) == (403, "read_only")
    assert await _key(guest("import/apply", token="x")) == "read_only"
    saved = await anybody.get(f"{outgoing.URL}/recipe/negroni.classic?notes=1&language=sv")
    assert saved.status == 200 and saved.headers["Content-Disposition"].endswith("Negroni.swizzle.json")
    assert (await anybody.get(f"{outgoing.URL}/recipe/nope")).status == 404
    # What is wrong with a file is told by the server's own words.
    wrong = await boss.post(incoming.URL, data=b"hello")
    assert (wrong.status, (await wrong.json())["translation_key"]) == (400, "import_not_ours")


async def test_only_an_admin_picks_who_may_only_look(hass, admin, guest, member, hass_admin_user, store) -> None:
    system = await hass.auth.async_create_system_user("Supervisor")
    found = await _ok(admin("access/users"))
    people = {one["id"]: one for one in found["people"]}
    assert (people[member.id]["admin"], people[hass_admin_user.id]["admin"], system.id in people) == (False, True, False)
    assert await _key(guest("access/users")) == "admins_only"
    assert await _key(guest("access/save", read_only_users=[])) == "admins_only"

    chosen = await _ok(admin("access/save", read_only_users=[member.id, hass_admin_user.id, system.id, "gone", member.id]))
    assert chosen == [member.id] == store.data["settings"]["read_only_users"]
    assert (await _ok(guest("data")))["access"]["read_only"] is True
    # The list isn't in what everybody gets, and no other command changes it.
    for one in (admin, guest):
        assert "read_only_users" not in (await _ok(one("data")))["settings"]
    assert await _key(admin("settings/save", read_only_users=[])) == "invalid_format"
    assert await _key(guest("access/save", read_only_users=[])) == "admins_only"
    assert await _key(guest("item/begin", item_id="x")) == "read_only"
    assert await _ok(admin("access/save", read_only_users=[])) == []


async def test_freshness_and_swaps_by_command(admin, store) -> None:
    home = next(iter(store.data["bars"]))
    today = dt_util.now().date().isoformat()
    vermouth = await _ok(admin("item/save", bar_id=home, ingredient_id="sweet_vermouth"))
    limes = await _ok(admin("item/save", bar_id=None, ingredient_id="lime"))
    assert (vermouth["opened_on"], limes["bought_on"]) == (None, today)
    assert (await _ok(admin("item/begin", item_id=vermouth["id"])))["opened_on"] == today
    said = (await _ok(admin("data")))["fresh"][vermouth["id"]]
    assert (said["days"], said["state"], said["why"]) == (60, None, "opened")
    await _ok(admin("ingredient/fresh", ingredient_id="sweet_vermouth", days=1))
    assert (await _ok(admin("data")))["fresh"][vermouth["id"]]["state"] == "close"
    assert (await _ok(admin("item/save", item_id=vermouth["id"], not_first=True)))["not_first"] is True
    assert await _key(admin("ingredient/fresh", ingredient_id="sweet_vermouth", days=-1)) == "invalid_format"
    await _ok(admin("ingredient/swaps", ingredient_id="campari", substitutes=["aperol"]))
    assert store.data["ingredient_overrides"]["campari"]["substitutes"] == ["aperol"]
    assert await _key(admin("ingredient/swaps", ingredient_id="campari", substitutes=["campari"])) == "swap_itself"
    own = await _ok(admin("ingredient/save", name="Pepper vodka", parent_id="vodka", flavoured=True))
    assert own["flavoured"] is True
