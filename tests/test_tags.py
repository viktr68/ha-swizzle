"""What Home Assistant's own tags are on, and what a scan does (SPEC §7c, QR and NFC labels)."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_mock_service

from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.setup import async_setup_component

from custom_components.swizzle import bars, tags

U = "u1"
MANIFEST = Path(__file__).parents[1] / "custom_components/swizzle/manifest.json"


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


@pytest.fixture
def ids(store) -> dict[str, str]:
    data = store.data
    bar = next(iter(data["bars"]))
    shelf = data["settings"]["locations"][0]["id"]
    gin = bars.add_item(data, {"bar_id": bar, "ingredient_id": "gin", "label": "Quagga", "location": shelf}, U)["id"]
    return {"bar": bar, "place": shelf, "item": gin}


@pytest.fixture
def phone(hass: HomeAssistant) -> str:
    """A phone with the Home Assistant app."""
    entry = MockConfigEntry(domain="mobile_app", data={"device_name": "Test Phone"})
    entry.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(config_entry_id=entry.entry_id, identifiers={("mobile_app", "1")}, name="Renamed")
    return device.id


@pytest.fixture
def told(hass: HomeAssistant) -> list[Any]:
    return async_mock_service(hass, "notify", "mobile_app_test_phone")


async def _scan(hass: HomeAssistant, tag_id: str, device_id: str | None) -> None:
    hass.bus.async_fire("tag_scanned", {"tag_id": tag_id, "name": None, "device_id": device_id})
    await hass.async_block_till_done()


def test_the_tag_integration_is_not_needed() -> None:
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assert "tag" not in [*manifest.get("dependencies", []), *manifest.get("after_dependencies", [])]


async def test_a_scan_offers_the_page_and_changes_nothing(hass, store, ids, phone, told) -> None:
    assert "tag" not in hass.config.components
    names = {"item": "Quagga", "place": "Shelf", "bar": "Bar"}
    paths = {"item": f"/swizzle/bar/item/{ids['item']}", "place": f"/swizzle/bar/place/{ids['place']}", "bar": f"/swizzle/tonight/at/{ids['bar']}"}
    for kind, target in ids.items():
        tags.link(store.data, kind, kind, target, True)
    before = json.dumps(store.data)
    for at, kind in enumerate(ids):
        await _scan(hass, kind, phone)
        assert len(told) == at + 1
        said = told[-1].data
        assert (said["title"], said["message"]) == (names[kind], "Tap to open it in Swizzle")
        assert (said["data"]["url"], said["data"]["clickAction"]) == (paths[kind], paths[kind])
    assert json.dumps(store.data) == before


async def test_what_says_nothing(hass, store, ids, phone, told) -> None:
    """A tag that is on nothing here, one that is only linked, a reader that is no phone, and a phone that
    can't be told."""
    tags.link(store.data, "quiet", "item", ids["item"], False)
    tags.link(store.data, "loud", "item", ids["item"], True)
    await _scan(hass, "somebody-elses", phone)
    await _scan(hass, "quiet", phone)
    await _scan(hass, "loud", None)
    await _scan(hass, "loud", "no-device")
    hass.services.async_remove("notify", "mobile_app_test_phone")
    await _scan(hass, "loud", phone)
    assert told == []


async def test_a_scan_through_home_assistants_tags(hass, store, ids, phone, told) -> None:
    assert await async_setup_component(hass, "tag", {})
    from homeassistant.components.tag import async_scan_tag  # noqa: PLC0415

    tags.link(store.data, "real", "bar", ids["bar"], True)
    await async_scan_tag(hass, "real", phone)
    await hass.async_block_till_done()
    assert len(told) == 1


async def test_nothing_listens_once_swizzle_is_unloaded(hass, loaded_entry, store, ids, phone, told) -> None:
    tags.link(store.data, "abc", "item", ids["item"], True)
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    await _scan(hass, "abc", phone)
    assert told == []
    assert await hass.config_entries.async_setup(loaded_entry.entry_id)
    assert loaded_entry.runtime_data.store.data["tag_links"]["abc"]["id"] == ids["item"]
    await _scan(hass, "abc", phone)
    assert len(told) == 1


def test_a_link_goes_with_what_it_is_on(store, ids) -> None:
    data = store.data
    patio = bars.save_bar(data, {"name": "Patio"}, None, U)["id"]
    bars.save_locations(data, [*data["settings"]["locations"], {"name": "Cellar"}])
    cellar = data["settings"]["locations"][-1]["id"]
    for tag_id, kind, target in (("a", "item", ids["item"]), ("b", "place", cellar), ("c", "bar", patio), ("d", "place", ids["place"])):
        tags.link(data, tag_id, kind, target, True)
    # Merged into the same thing at another bar, it is on that one.
    there = bars.add_item(data, {"bar_id": patio, "ingredient_id": "gin", "label": "Quagga"}, U)["id"]
    bars.move_item(data, ids["item"], patio, None, U)
    assert ids["item"] not in data["items"] and data["tag_links"]["a"]["id"] == there
    store.async_changed()
    assert set(data["tag_links"]) == {"a", "b", "c", "d"}
    bars.save_locations(data, data["settings"]["locations"][:-1])
    bars.delete_item(data, there)
    bars.delete_bar(data, patio)
    store.async_changed()
    assert set(data["tag_links"]) == {"d"}


async def test_the_commands(hass, hass_ws_client, store, ids) -> None:
    client = await hass_ws_client(hass)

    async def send(command: str, **values: Any) -> Any:
        await client.send_json_auto_id({"type": f"swizzle/{command}", **values})
        reply = await client.receive_json()
        return reply["result"] if reply["success"] else reply["error"].get("translation_key") or reply["error"]["code"]

    link = {"kind": "item", "id": ids["item"], "notify": True}
    assert await send("tag/link", tag_id="abc", kind="item", target_id=ids["item"]) == link
    assert (await send("data"))["tag_links"] == {"abc": link}
    assert await send("tag/link", tag_id="abc", kind="bar", target_id=ids["bar"], notify=False) == {"kind": "bar", "id": ids["bar"], "notify": False}
    assert await send("tag/link", tag_id="abc", kind="bar", target_id=ids["item"]) == "not_found"
    assert await send("tag/link", tag_id="abc", kind="drink", target_id="negroni") == "invalid_format"
    assert await send("tag/unlink", tag_id="abc") is None
    assert await send("tag/unlink", tag_id="abc") == "not_found"

    assert (await send("stats", period="12m"))["made"] == 0
    assert await send("stats", period="week") == "invalid_format"
    assert (await send("year", year=2020))["there"] is False


async def test_who_may_only_look_sees_figures_and_links_nothing(hass, hass_ws_client, store, ids) -> None:
    user = await hass.auth.async_create_user("Looker")
    store.data["settings"]["read_only_users"] = [user.id]
    refresh = await hass.auth.async_create_refresh_token(user, "https://example.com/app")
    client = await hass_ws_client(hass, hass.auth.async_create_access_token(refresh))
    tags.link(store.data, "abc", "item", ids["item"], True)
    for command, there in (
        ({"type": "swizzle/stats", "period": "all"}, True),
        ({"type": "swizzle/year", "year": 2026}, True),
        ({"type": "swizzle/tag/link", "tag_id": "x", "kind": "item", "target_id": ids["item"]}, False),
        ({"type": "swizzle/tag/unlink", "tag_id": "abc"}, False),
    ):
        await client.send_json_auto_id(command)
        assert (await client.receive_json())["success"] is there
    assert set(store.data["tag_links"]) == {"abc"}
