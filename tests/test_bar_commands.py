"""The commands that change the bar, as the panel sends them."""

from __future__ import annotations

from typing import Any

import pytest

from homeassistant.core import HomeAssistant

from custom_components.swizzle import websocket_api, websocket_guest
from custom_components.swizzle.access import ADMIN, OWN, READS, SHARED, access_of
from custom_components.swizzle.catalog import INGREDIENTS


@pytest.fixture
async def send(hass: HomeAssistant, hass_ws_client, loaded_entry):
    client = await hass_ws_client(hass)

    async def _send(command: str, **fields: Any) -> dict[str, Any]:
        await client.send_json_auto_id({"type": f"swizzle/{command}", **fields})
        return await client.receive_json()

    _send.client = client
    return _send


async def _ok(reply) -> Any:
    reply = await reply
    assert reply["success"], reply
    return reply["result"]


async def test_filling_and_changing_a_bar(send) -> None:
    home = (await _ok(send("data")))["bars"][0]["id"]
    cart = await _ok(send("bar/save", name="  Cart ", icon="mdi:cart"))
    assert cart["name"] == "Cart"
    item = await _ok(send("item/save", bar_id=home, ingredient_id="vodka", label="Absolut", spares=1))
    assert item["status"] == "have"
    moved = await _ok(send("item/move", item_id=item["id"], bar_id=cart["id"], quantity=1))
    assert moved["bar_id"] == cart["id"]
    await _ok(send("item/status", item_id=moved["id"], status="low"))
    await _ok(send("item/save", item_id=moved["id"], label="", notes=" x "))
    await _ok(send("bar/put_away", bar_id=cart["id"], away=True))
    data = await _ok(send("data"))
    assert [bar["away"] for bar in data["bars"]] == [False, True]
    changed = next(i for i in data["items"] if i["id"] == moved["id"])
    assert (changed["status"], changed["label"], changed["notes"]) == ("low", None, "x")
    await _ok(send("item/delete", item_id=moved["id"]))
    await _ok(send("bar/delete", bar_id=cart["id"]))
    await _ok(send("item/save", item_id=item["id"], spares=1))
    assert (await _ok(send("item/open_spare", item_id=item["id"])))["spares"] == 0


async def test_own_ingredients_and_places(send) -> None:
    shrub = await _ok(send("ingredient/save", name="Shrub", kind="syrup", abv=None))
    await _ok(send("ingredient/save", ingredient_id=shrub["id"], name="Berry shrub"))
    assert (await _ok(send("data")))["ingredients"][0]["name"] == "Berry shrub"
    await _ok(send("ingredient/delete", ingredient_id=shrub["id"]))
    places = await _ok(send("locations/save", locations=[{"name": "Drawer"}]))
    assert [p["name"] for p in places] == ["Drawer"]


async def test_the_built_in_ingredients(send) -> None:
    builtin = await _ok(send("builtin"))
    assert len(builtin["ingredients"]) == len(INGREDIENTS)
    assert builtin["kinds"][0] == "spirit"
    assert (len(builtin["drinks"]), builtin["lists"]["units"][0]) == (215, "ml")
    assert builtin["lists"]["occasions"][0] == "welcome"
    assert next(d for d in builtin["drinks"] if d["id"] == "bellini")["occasions"] == ["welcome", "brunch"]


async def test_a_refusal_says_why(send) -> None:
    home = (await _ok(send("data")))["bars"][0]["id"]
    error = (await send("bar/put_away", bar_id=home, away=True))["error"]
    assert (error["code"], error["translation_key"], error["translation_domain"]) == ("last_bar", "last_bar", "swizzle")
    assert error["message"] == "At least one bar has to stay in use"


@pytest.mark.parametrize(
    "wrong",
    [
        {"spares": -1},
        {"spares": True},
        {"count": 1.5},
        {"status": "full"},
        {"opened_on": "yesterday"},
        {"opened_on": 5},
        {"abv": 101},
        {"label": "x" * 81},
        {"label": 5},
        {"vintage": 20},
        {"created_by": "someone"},
        {"glass": "bucket"},
    ],
)
async def test_wrong_values_are_refused(send, wrong) -> None:
    reply = await send("item/save", ingredient_id="gin", **wrong)
    assert reply["error"]["code"] == "invalid_format"
    assert (await _ok(send("data")))["items"] == []


async def test_a_bar_needs_a_name_and_a_plain_icon(send) -> None:
    for wrong in ({"name": "  "}, {"name": "A", "icon": "javascript:1"}):
        assert (await send("bar/save", **wrong))["error"]["code"] == "invalid_format"


async def test_other_panels_are_told(hass: HomeAssistant, hass_ws_client, send) -> None:
    other = await hass_ws_client(hass)
    await other.send_json_auto_id({"type": "swizzle/subscribe"})
    assert (await other.receive_json())["success"]
    await _ok(send("bar/save", name="Cart"))
    assert (await other.receive_json())["type"] == "event"
    # A refused change changed nothing.
    assert not (await send("bar/delete", bar_id="x"))["success"]
    await other.send_json_auto_id({"type": "swizzle/data"})
    assert (await other.receive_json())["type"] == "result"


GUEST_COMMANDS = [getattr(websocket_guest, name) for name in ("ws_status", "ws_start", "ws_end", "ws_let_in", "ws_preview")]


async def test_everything_that_writes_is_shared_or_somebodys_own() -> None:
    marks = {
        READS: {"ws_data", "ws_builtin", "ws_subscribe", "ws_temperatures", "ws_scale_read", "ws_menu_plan", "ws_plan_needs", "ws_status", "ws_preview", "ws_stats", "ws_year"},
        ADMIN: {"ws_access_users", "ws_access_save"},
        OWN: {"ws_pour_log", "ws_pour_save", "ws_pour_rate", "ws_pour_delete", "ws_photos_set", "ws_blind_score"},
    }
    for command in (*websocket_api.COMMANDS, *GUEST_COMMANDS):
        name = command.__name__
        assert access_of(command) == next((mark for mark, some in marks.items() if name in some), SHARED), name


async def test_a_read_only_user_changes_nothing(
    hass: HomeAssistant, hass_ws_client, hass_admin_user, loaded_entry
) -> None:
    member = await hass.auth.async_create_user("Member")
    refresh = await hass.auth.async_create_refresh_token(member, "https://example.com/app")
    loaded_entry.runtime_data.store.data["settings"]["read_only_users"] = [member.id]
    client = await hass_ws_client(hass, hass.auth.async_create_access_token(refresh))
    await client.send_json_auto_id({"type": "swizzle/bar/save", "name": "Cart"})
    assert (await client.receive_json())["error"]["translation_key"] == "read_only"
    assert len(loaded_entry.runtime_data.store.data["bars"]) == 1
