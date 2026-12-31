"""`swizzle/data`, and who may do what (SPEC §10)."""

from __future__ import annotations

from typing import Any
from unittest.mock import MagicMock

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant

from custom_components.swizzle import access, catalog
from custom_components.swizzle.const import COLLECTIONS, DOMAIN, UNSENT


async def _data(client) -> dict[str, Any]:
    await client.send_json_auto_id({"type": "swizzle/data"})
    return await client.receive_json()


async def test_data_is_one_empty_bar_at_first(
    hass: HomeAssistant, hass_ws_client, hass_admin_user, loaded_entry
) -> None:
    reply = await _data(await hass_ws_client(hass))
    assert reply["success"]
    result = reply["result"]
    assert [bar["name"] for bar in result.pop("bars")] == ["Bar"]
    settings = result.pop("settings")
    assert (set(settings), settings["units"]) == (
        {"locations", "units", "weights", "scale", "shopping_list", "shopping_low", "order_phones", "glass_ml"}, "ml",
    )
    # The shopping list is off until somebody picks one (SPEC §8a).
    assert (settings["shopping_list"], settings["shopping_low"], settings["order_phones"]) == (None, False, [])
    matches = result.pop("matches")
    assert len(matches["bars"]) == 1 and set(matches["drinks"]) == set(catalog.DRINKS)
    assert result == {
        **{name: [] for name in COLLECTIONS if name not in ("bars", *UNSENT)},
        "blind_tests": [],
        "favourites": [],
        "tag_links": {},
        "bought": [],
        "weighing": {},
        "fresh": {},
        "access": {"read_only": False, "admin": True, "user_id": hass_admin_user.id},
        "people": {},
    }


async def test_data_tells_the_viewers_access(
    hass: HomeAssistant, hass_ws_client, hass_admin_user, loaded_entry
) -> None:
    member = await hass.auth.async_create_user("Member")
    refresh = await hass.auth.async_create_refresh_token(member, "https://example.com/app")
    client = await hass_ws_client(hass, hass.auth.async_create_access_token(refresh))
    assert (await _data(client))["result"]["access"] == {"read_only": False, "admin": False, "user_id": member.id}

    settings = loaded_entry.runtime_data.store.data["settings"]
    settings["read_only_users"] = [member.id, hass_admin_user.id]
    assert (await _data(client))["result"]["access"] == {"read_only": True, "admin": False, "user_id": member.id}
    # An admin is never read-only, listed or not.
    admin = await hass_ws_client(hass)
    assert (await _data(admin))["result"]["access"] == {"read_only": False, "admin": True, "user_id": hass_admin_user.id}


async def test_data_when_not_loaded(hass: HomeAssistant, hass_ws_client, loaded_entry) -> None:
    await hass.config_entries.async_unload(loaded_entry.entry_id)
    await hass.async_block_till_done()
    reply = await _data(await hass_ws_client(hass))
    assert not reply["success"]
    assert reply["error"]["code"] == "not_loaded"
    assert reply["error"]["translation_key"] == "not_loaded"
    assert reply["error"]["message"] == "Swizzle is not loaded"


async def test_every_command_has_a_mark(hass: HomeAssistant, loaded_entry) -> None:
    """A new `swizzle/*` command without @access.shared/own/reads fails here."""
    commands = {
        command: handler
        for command, (handler, _schema) in hass.data[websocket_api.DOMAIN].items()
        if command.startswith(f"{DOMAIN}/")
    }
    assert "swizzle/data" in commands
    unmarked = [c for c, handler in commands.items() if access.access_of(handler) not in access.KINDS]
    assert unmarked == []


async def test_a_shared_command_refuses_a_read_only_user(
    hass: HomeAssistant, hass_admin_user, loaded_entry
) -> None:
    """The rule itself, on made-up commands: both a sync and an async one."""
    ran: list[str] = []

    @access.shared
    def change(hass, connection, msg) -> None:
        ran.append("sync")

    @access.shared
    async def change_async(hass, connection, msg) -> None:
        ran.append("async")

    # hass_admin_user is there because HA makes the very first user the owner.
    member = await hass.auth.async_create_user("Member")
    assert not member.is_admin
    connection = MagicMock(user=member)
    change(hass, connection, {"id": 1})
    await change_async(hass, connection, {"id": 2})
    assert ran == ["sync", "async"]
    connection.send_error.assert_not_called()

    loaded_entry.runtime_data.store.data["settings"]["read_only_users"] = [member.id]
    change(hass, connection, {"id": 3})
    await change_async(hass, connection, {"id": 4})
    assert ran == ["sync", "async"]
    assert [call.args[:2] for call in connection.send_error.call_args_list] == [
        (3, "unauthorized"),
        (4, "unauthorized"),
    ]
