"""Collections (SPEC §4, Collection): their rules, their commands, who may change them, and files (§11a)."""

from __future__ import annotations

from datetime import UTC, datetime
import json
from typing import Any

import pytest

from homeassistant.core import HomeAssistant

from custom_components.swizzle import bars, collected, filed, incoming, outgoing, recipes
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data

U = "u1"


@pytest.fixture
def data() -> dict[str, Any]:
    return _home()


def _home() -> dict[str, Any]:
    data = empty_data()
    bars.ensure_start(data, "en")
    return data


def _refused(key: str):
    return pytest.raises(SwizzleError, check=lambda err: err.key == key)


def _collection(data, *drink_ids: str, **values: Any) -> dict[str, Any]:
    return collected.save(data, {"name": "Christmas", "drink_ids": list(drink_ids), **values}, None, U)


def _own(data) -> str:
    version = {"name": "First", "glass": "coupe", "lines": [{"ingredient_id": "gin", "amount": 4, "unit": "cl"}]}
    return recipes.add_drink(data, {"name": "Mine"}, version, U)["id"]


def test_a_collection_has_each_drink_once_and_in_order(data) -> None:
    own = _own(data)
    one = _collection(data, "negroni", own, "daiquiri", "negroni")
    assert (one["name"], one["note"], one["drink_ids"], one["created_by"]) == ("Christmas", None, ["negroni", own, "daiquiri"], U)
    other = collected.save(data, {"name": "Empty"}, None, U)
    collected.put(data, other["id"], "negroni", True)
    # A drink can be in several, and each has a list of its own.
    assert (other["drink_ids"], len(one["drink_ids"]), collected.COLLECTION_DEFAULTS["drink_ids"]) == (["negroni"], 3, [])
    collected.save(data, {"drink_ids": ["daiquiri", own, "negroni"]}, one["id"], U)
    collected.save(data, {"note": "For the 24th"}, one["id"], U)
    assert (one["name"], one["note"], one["drink_ids"]) == ("Christmas", "For the 24th", ["daiquiri", own, "negroni"])


def test_what_is_refused(data) -> None:
    for values in ({}, {"name": None}):
        with _refused("name_missing"):
            collected.save(data, values, None, U)
    # A version is not a drink, nor is a bottle.
    for wrong in ("nope", "negroni.classic", "gin"):
        with _refused("not_found"):
            _collection(data, "negroni", wrong)
    assert data["collections"] == {}
    one = _collection(data, "negroni")
    with _refused("name_missing"):
        collected.save(data, {"name": None}, one["id"], U)
    with _refused("not_found"):
        collected.save(data, {"drink_ids": ["nope"]}, one["id"], U)
    for collection_id, drink_id in (("nope", "negroni"), (one["id"], "nope")):
        with _refused("not_found"):
            collected.put(data, collection_id, drink_id, True)
    with _refused("not_found"):
        collected.delete(data, "nope")
    assert (one["name"], one["drink_ids"]) == ("Christmas", ["negroni"])


def test_putting_a_drink_in_and_taking_it_out(data) -> None:
    one = _collection(data, "negroni", "daiquiri")
    collected.put(data, one["id"], "mojito", True)
    collected.put(data, one["id"], "negroni", True)  # there already: it keeps its place
    assert one["drink_ids"] == ["negroni", "daiquiri", "mojito"]
    collected.put(data, one["id"], "daiquiri", False)
    collected.put(data, one["id"], "daiquiri", False)
    assert one["drink_ids"] == ["negroni", "mojito"]


def test_a_deleted_drink_leaves_every_collection(data) -> None:
    own = _own(data)
    one, other = _collection(data, "negroni", own, "daiquiri"), _collection(data, own)
    recipes.delete_drink(data, own)
    assert (one["drink_ids"], other["drink_ids"]) == (["negroni", "daiquiri"], [])


def test_a_deleted_collection_deletes_no_drink(data) -> None:
    own = _own(data)
    one, other = _collection(data, own), _collection(data, own)
    collected.delete(data, one["id"])
    assert list(data["collections"]) == [other["id"]] and own in data["drinks"] and len(data["versions"]) == 1


def test_a_hidden_drink_stays_where_it_was(data) -> None:
    one = _collection(data, "negroni", "daiquiri")
    recipes.hide_drink(data, "negroni", True)
    assert one["drink_ids"] == ["negroni", "daiquiri"]


# --- Files -----------------------------------------------------------------------------------


def _file(data) -> dict[str, Any]:
    return json.loads(json.dumps(outgoing.backup(data, {}, "0.5.0", datetime(2026, 12, 31, tzinfo=UTC))))


def _merge(data, doc, **more: Any) -> tuple[dict[str, Any], dict[str, Any]]:
    return incoming.merge(data, filed.backup(doc)[0], language="en", **more)[:2]


def test_collections_are_in_a_backup_and_come_back_as_they_were(data) -> None:
    one = _collection(data, "negroni", _own(data), note="Ours")
    new, report = _merge(_home(), _file(data))
    assert new["collections"] == {one["id"]: one}
    assert report["new"]["collections"] == {"count": 1, "names": ["Christmas"]}
    # Again, into the same home: nothing to do.
    again, report = _merge(new, _file(data))
    assert again == new and report["here"]["collections"]["count"] == 1


def test_a_home_with_only_a_collection_is_not_empty(data) -> None:
    assert incoming.is_empty(data)
    _collection(data)
    assert not incoming.is_empty(data)


def test_importing_takes_nothing_out_of_a_collection(data) -> None:
    one = _collection(data, "negroni", "daiquiri")
    doc = _file(data)
    mine = _own(data)
    collected.save(data, {"name": "Winter", "drink_ids": ["mojito", "daiquiri", mine]}, one["id"], U)
    alone = _collection(data, "mojito", name="Only here")
    before = json.loads(json.dumps(data))

    new, report = _merge(data, doc)
    assert report["differs"]["collections"] == {"count": 1, "names": ["Christmas"]}
    assert data == before and new["collections"] == data["collections"]

    new, _ = _merge(data, doc, theirs=True)
    assert new["collections"][one["id"]]["name"] == "Christmas"
    assert new["collections"][one["id"]]["drink_ids"] == ["negroni", "daiquiri", "mojito", mine]
    assert new["collections"][alone["id"]] == alone


@pytest.mark.parametrize("drink_ids", [["nope"], ["negroni.classic"], ["negroni", "negroni"], "negroni", [5], None])
def test_a_file_with_a_wrong_collection_is_refused(data, drink_ids) -> None:
    one = _collection(data, "negroni")
    doc = _file(data)
    doc["data"]["collections"][one["id"]]["drink_ids"] = drink_ids
    with _refused("import_damaged"):
        filed.backup(doc)


def test_an_older_file_has_none(data) -> None:
    doc = {**_file(data), "minor_version": 12}
    del doc["data"]["collections"]
    assert filed.backup(doc)[0]["collections"] == {}


# --- Through the panel's commands ---------------------------------------------------------------


async def _sender(hass_ws_client, hass: HomeAssistant, *token: str) -> Any:
    client = await hass_ws_client(hass, *token)

    async def send(command: str, **values: Any) -> Any:
        await client.send_json_auto_id({"type": f"swizzle/{command}", **values})
        reply = await client.receive_json()
        return reply["result"] if reply["success"] else reply["error"].get("translation_key") or reply["error"]["code"]

    return send


async def test_the_commands(hass: HomeAssistant, hass_ws_client, loaded_entry) -> None:
    send = await _sender(hass_ws_client, hass)
    one = await send("collection/save", name=" Christmas ", note="  ", drink_ids=["negroni"])
    assert (one["name"], one["note"], one["drink_ids"]) == ("Christmas", None, ["negroni"])
    assert (await send("collection/drink", collection_id=one["id"], drink_id="daiquiri", inside=True))["drink_ids"] == ["negroni", "daiquiri"]
    saved = await send("collection/save", collection_id=one["id"], drink_ids=["daiquiri", "negroni"])
    assert (saved["name"], saved["drink_ids"]) == ("Christmas", ["daiquiri", "negroni"])
    assert await send("collection/save") == "name_missing"
    assert await send("collection/save", name="A", drink_ids=[5]) == "invalid_format"
    assert await send("collection/drink", collection_id=one["id"], drink_id="nope", inside=True) == "not_found"
    assert [found["id"] for found in (await send("data"))["collections"]] == [one["id"]]
    await send("collection/delete", collection_id=one["id"])
    assert (await send("data"))["collections"] == []


async def test_a_read_only_user_sees_them_and_changes_nothing(hass: HomeAssistant, hass_ws_client, hass_admin_user, loaded_entry) -> None:
    store = loaded_entry.runtime_data.store
    one = _collection(store.data, "negroni")
    member = await hass.auth.async_create_user("Member")
    refresh = await hass.auth.async_create_refresh_token(member, "https://example.com/app")
    store.data["settings"]["read_only_users"] = [member.id]
    send = await _sender(hass_ws_client, hass, hass.auth.async_create_access_token(refresh))
    assert (await send("data"))["collections"][0]["drink_ids"] == ["negroni"]
    for command, values in (
        ("save", {"name": "Mine"}),
        ("save", {"collection_id": one["id"], "name": "Mine"}),
        ("drink", {"collection_id": one["id"], "drink_id": "mojito", "inside": True}),
        ("delete", {"collection_id": one["id"]}),
    ):
        assert await send(f"collection/{command}", **values) == "read_only"
    assert store.data["collections"] == {one["id"]: one} and (one["name"], one["drink_ids"]) == ("Christmas", ["negroni"])
