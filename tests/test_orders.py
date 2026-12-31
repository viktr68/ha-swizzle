"""What guests ask for on the guest page (SPEC §7b): the first thing anybody without a login can write.

What is refused, what the host does with it, and that no name is left anywhere.
"""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any
from unittest.mock import patch

import pytest
from pytest_homeassistant_custom_component.common import async_capture_events, async_fire_time_changed

from homeassistant.const import MATCH_ALL
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.swizzle import bars, batches, guest, menus, orders, outgoing
from custom_components.swizzle.const import DOMAIN, EVENT_POUR_LOGGED, STORAGE_KEY

from .pages import OnePage

BASE = f"/api/{DOMAIN}"
NEGRONI, DAIQUIRI = "negroni.classic", "daiquiri.classic"
NAME = "Zebedee"
U = "u1"


class Phone:
    """A guest's own phone, with the id it made up."""

    def __init__(self, client: Any, page: OnePage, name: str = "a") -> None:
        self.client, self.page = client, page
        self.headers = {guest.VISITOR_HEADER: name * 22}

    def _at(self, tail: str) -> str:
        return f"{BASE}/guest/{self.page.running()['code']}/{tail}"

    async def send(self, **what: Any) -> Any:
        return await self.client.post(self._at("send"), json=what, headers=self.headers)

    async def key(self, **what: Any) -> str | int:
        """Why it was refused: the key, or else the status."""
        response = await self.send(**what)
        return (await response.json())["error"] if response.status == 409 else response.status

    async def order(self, entry_id: str = NEGRONI, name: str | None = None) -> str:
        response = await self.send(order=entry_id, name=name)
        assert response.status == 200, await response.text()
        return (await response.json())["orders"][-1]["id"]

    async def data(self) -> dict[str, Any]:
        return await (await self.client.get(self._at("data"), headers=self.headers)).json()

    async def states(self) -> list[str]:
        return [one["state"] for one in (await self.data())["orders"]]


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


@pytest.fixture
def ids(store) -> dict[str, str]:
    """A bar with a Negroni and a beer, and nothing for a Daiquiri. One good bottle is being saved."""
    data = store.data
    home = next(iter(data["bars"]))
    add = lambda ingredient_id, **more: bars.add_item(data, {"bar_id": home, "ingredient_id": ingredient_id, **more}, U)["id"]  # noqa: E731
    found = {"home": home, "gin": add("gin", size_ml=700, remaining_ml=700)}
    for one in ("sweet_vermouth", "campari"):
        add(one)
    found |= {"beer": add("ipa", label="Hop Garden", serve=True, count=6), "saved": add("scotch", label="Good", serve=True, off_menu=True)}
    entries = [{"version_id": NEGRONI}, {"version_id": DAIQUIRI}, *({"item_id": found[one]} for one in ("beer", "saved")), {"ingredient_id": "water"}]
    found["menu"] = menus.save(data, {"name": "Tonight", "entries": entries}, None, U)["id"]
    store.async_changed()
    return found


@pytest.fixture
def page(hass: HomeAssistant, ids) -> OnePage:
    return OnePage(hass)


@pytest.fixture
async def visitor(hass_client_no_auth, page) -> Any:
    return await hass_client_no_auth()


@pytest.fixture
async def phone(page, ids, visitor) -> Phone:
    await page.start({"orders": True, "menu_id": ids["menu"]})
    return Phone(visitor, page)


@pytest.fixture
async def host(hass_ws_client) -> Any:
    client = await hass_ws_client()

    async def send(command: str, **values: Any) -> Any:
        await client.send_json_auto_id({"type": f"{DOMAIN}/{command}", **values})
        reply = await client.receive_json()
        return reply["result"] if reply["success"] else reply["error"].get("translation_key") or reply["error"]["code"]

    return send


# ----- what is refused --------------------------------------------------------------------


async def test_nothing_can_be_asked_for_unless_the_host_said_so(page, ids, visitor, store) -> None:
    """Off by default: the same 404 as an address that isn't there. So it is with a wrong code, and with no page."""
    url = f"{BASE}/guest/{'A' * 22}/send"
    headers = {guest.VISITOR_HEADER: "a" * 22}
    assert (await visitor.post(url, json={"order": NEGRONI}, headers=headers)).status == 404
    await page.start({})
    off = Phone(visitor, page)
    for what in ({"order": NEGRONI}, {"take_back": "x"}, {"blind": "x", "scores": [1, 2]}, {}):
        response = await off.send(**what)
        assert (response.status, await response.text()) == (404, "404: Not Found")
    data = await off.data()
    assert (data["ordering"], data["orders"]) == (False, [])
    # With only blind tastings on, an order isn't taken either.
    await page.start({"blind": True})
    assert await off.key(order=NEGRONI) == 400
    await page.start({"orders": True})
    assert (await visitor.post(url, json={"order": NEGRONI}, headers=headers)).status == 404
    assert await off.key(blind="x", scores=[1, 2]) == 400
    assert not store.orders.waiting()


async def test_only_what_is_on_the_menu_now_and_can_be_had(phone, ids, store, page) -> None:
    out = ("margarita.classic", DAIQUIRI, ids["saved"], ids["gin"], ids["menu"], ids["home"], "nope", "../../x")
    assert [await phone.key(order=one) for one in out] == ["order_out"] * len(out)
    # What runs out can't be asked for any more, whatever the phone still shows.
    store.data["items"][ids["beer"]] |= {"count": 0, "status": "out"}
    store.async_changed()
    assert await phone.key(order=ids["beer"]) == "order_out"
    assert not store.orders.waiting()
    await phone.order("water")
    await page.start({"orders": True, "menu_id": ids["menu"], "leave_out": ["water"]})
    assert await phone.key(order="water") == "order_out"


@pytest.mark.parametrize(
    "what",
    [
        {},
        {"order": None},
        {"order": 7},
        {"order": ""},
        {"order": "x" * 65},
        {"order": [NEGRONI]},
        {"order": {"$ne": ""}},
        {"order": NEGRONI, "name": 7},
        {"order": NEGRONI, "name": ["Kim"]},
        {"order": NEGRONI, "name": "x" * 31},
        {"order": NEGRONI, "servings": 40},
        {"order": NEGRONI, "bar_id": "other"},
        {"order": NEGRONI, "take_back": "x"},
        {"take_back": 7},
        {"take_back": None},
        {"start": True},
    ],
)
async def test_the_wrong_shape_is_refused(phone, store, what) -> None:
    assert await phone.key(**what) == 400
    assert not store.orders.waiting()


@pytest.mark.parametrize("body", ["", "x", "[]", "null", "7", '"order"', '{"order": NaN}', "[" * 1900, '{"order"', b"\xff\xfe\x00"])
async def test_what_is_no_json_is_refused(phone, store, body) -> None:
    url = phone._at("send")  # noqa: SLF001
    response = await phone.client.post(url, data=body, headers={**phone.headers, "Content-Type": "application/json"})
    assert response.status == 400
    assert not store.orders.waiting()


async def test_too_much_other_kinds_and_nameless_phones_are_refused(phone, store) -> None:
    url = phone._at("send")  # noqa: SLF001
    body, json_ = json.dumps({"order": NEGRONI}), {"Content-Type": "application/json"}

    async def status(data: Any, headers: dict[str, str]) -> int:
        return (await phone.client.post(url, data=data, headers=headers)).status

    assert await status(body + " " * guest.SENT_BYTES, phone.headers | json_) == 413

    async def in_parts() -> Any:
        """Without saying beforehand how much there is."""
        for _ in range(50):
            yield b" " * 100

    assert await status(in_parts(), phone.headers | json_) == 413
    # What a form on another site could send without asking first.
    for kind in ("text/plain", "application/x-www-form-urlencoded", "multipart/form-data; boundary=x"):
        assert await status(body, phone.headers | {"Content-Type": kind}) == 415
    for name in (None, "", "short", "a" * 65, "a" * 20 + "/.", "é" * 22):
        said = {} if name is None else {guest.VISITOR_HEADER: name}
        assert await status(body, json_ | said) == 400, name
    assert not store.orders.waiting()
    assert await status(body, phone.headers | json_) == 200


async def test_other_methods_are_refused(phone) -> None:
    for method in ("get", "put", "delete", "patch"):
        assert (await getattr(phone.client, method)(phone._at("send"))).status == 405  # noqa: SLF001


async def test_it_has_the_headers_of_the_rest_of_the_page(phone) -> None:
    for response in (await phone.send(order=NEGRONI), await phone.send(order="nope"), await phone.send()):
        for key, value in guest.HEADERS.items():
            assert response.headers[key] == value


async def test_nobody_outside_the_home_sends_anything_to_a_local_page(phone, store) -> None:
    with patch.object(guest, "_at_home", return_value=False):
        assert (await phone.send(order=NEGRONI)).status == 404
    assert not store.orders.waiting()


# ----- how many ------------------------------------------------------------------------------


async def test_one_phone_has_so_many_waiting_and_so_many_an_evening(phone, store, host) -> None:
    first = [await phone.order() for _ in range(orders.WAITING_FOR_ONE)]
    assert await phone.key(order=NEGRONI) == "order_wait"
    # One taken back makes room, and doesn't count.
    await phone.send(take_back=first[0])
    await phone.order()
    for _ in range(orders.FROM_ONE - orders.WAITING_FOR_ONE):
        await host("order/decline", order_id=store.orders.waiting()[0].id)
        await phone.order()
    for one in store.orders.waiting():
        await host("order/decline", order_id=one.id)
    assert await phone.key(order=NEGRONI) == "order_enough"


async def test_the_queue_has_an_end_whoever_asks(phone, page, visitor, store) -> None:
    """Somebody who makes up new phones all the time fills the queue and no more."""
    with patch.object(orders, "WAITING_IN_ALL", 4):
        for one in "abcd":
            await Phone(visitor, page, one).order()
        assert await Phone(visitor, page, "e").key(order=NEGRONI) == "order_full"
    with patch.object(orders, "IN_ALL", 4):
        for one in store.orders.waiting():
            store.orders.settle(one, orders.DECLINED)
        assert await Phone(visitor, page, "e").key(order=NEGRONI) == "order_full"
    assert len(store.orders._all) == 4  # noqa: SLF001


async def test_sending_has_a_limit_of_its_own_per_address(phone, page) -> None:
    with patch.dict(guest.LIMITS, {"send": 3}):
        assert [await phone.key(order="nope") for _ in range(4)] == ["order_out"] * 3 + [429]
        assert (await phone.data())["ordering"]  # looking goes on


# ----- the name -------------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("typed", "kept"),
    [
        (None, None),
        ("", None),
        ("  \n ", None),
        ("  Kim ", "Kim"),
        ("Kim\nand\tRobin", "Kim and Robin"),
        ("K\u202eim\u200b\u0000", "Kim"),
        ("\ud800Kim", "Kim"),
        ("<b>Kim</b>", "<b>Kim</b>"),  # shown as it is typed: the panel draws it as text
        ("Zoë 王", "Zoë 王"),
    ],
)
def test_a_name_is_one_line_of_plain_text(typed, kept) -> None:
    assert orders.clean_name(typed) == kept


async def test_who_gets_the_names(hass, hass_client, hass_client_no_auth, hass_ws_client, phone, store) -> None:
    await phone.order(name=NAME)
    assert (await (await hass_client_no_auth()).get(orders.URL)).status == 401
    response = await (await hass_client()).get(orders.URL)
    (one,) = await response.json()
    assert (one["version_id"], one["item_id"], one["name"], response.headers["Cache-Control"]) == (NEGRONI, None, NAME, "no-store")
    # Not another guest, nor the one who sent it: they know.
    assert NAME not in json.dumps(await phone.data())
    other = Phone(phone.client, phone.page, "b")
    assert (await other.data())["orders"] == []

    # A read-only user neither sees the queue nor acts on it, nor is told that it changed.
    user = await hass.auth.async_create_user("Looker")
    store.data["settings"]["read_only_users"] = [user.id]
    token = hass.auth.async_create_access_token(await hass.auth.async_create_refresh_token(user, "https://example.com/app"))
    assert (await (await hass_client(token)).get(orders.URL)).status == 403
    client = await hass_ws_client(hass, token)
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe"})
    assert (await client.receive_json())["success"]
    await phone.order(name=NAME)
    for command in ("order/made", "order/decline"):
        await client.send_json_auto_id({"type": f"{DOMAIN}/{command}", "order_id": one["id"]})
        assert (await client.receive_json())["error"]["translation_key"] == "read_only"
    assert len(store.orders.waiting()) == 2


async def test_no_name_is_left_after_an_evening(
    hass: HomeAssistant, hass_client, hass_storage, hass_ws_client, phone, ids, store, caplog: pytest.LogCaptureFixture
) -> None:
    """The check of Phase 8 (SPEC §13): orders come in, are made and logged, and leave no names behind.
    With every logger at its most talkative."""
    caplog.set_level(logging.DEBUG)
    for name in ("homeassistant.helpers.http", "homeassistant.components.websocket_api.http.connection", "aiohttp.access"):
        caplog.set_level(logging.DEBUG, logger=name)
    events = async_capture_events(hass, MATCH_ALL)
    client = await hass_ws_client()
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe"})
    heard = [await client.receive_json()]

    async def call(command: str, **values: Any) -> Any:
        await client.send_json_auto_id({"type": f"{DOMAIN}/{command}", **values})
        while True:
            heard.append(await client.receive_json())
            if heard[-1]["type"] == "result":
                assert heard[-1]["success"], heard[-1]
                return heard[-1]["result"]

    for entry_id in (NEGRONI, ids["beer"], "water"):
        await phone.order(entry_id, NAME)
    await phone.key(order="nope", name=NAME)
    await phone.key(order=NEGRONI, name=NAME, more=1)
    queue = await (await (await hass_client()).get(orders.URL)).json()
    assert [one["name"] for one in queue] == [NAME] * 3
    declined, served, water = queue
    await call("order/decline", order_id=declined["id"])
    await call("order/made", order_id=served["id"], serving="bottle")
    await call("order/made", order_id=water["id"])
    assert NAME not in repr(store.orders._all)  # noqa: SLF001
    assert all(one.name is None for one in store.orders._all.values())  # noqa: SLF001
    await phone.order(NEGRONI, NAME)  # and one that nobody gets to
    assert NAME not in repr(store.orders.waiting())
    kept = [await call(one) for one in ("data", "guest_page/status", "guest_page/view")]
    await call("guest_page/end", place=ids["home"])
    await store.async_flush()
    await hass.async_block_till_done()

    assert "order/made" in caplog.text and "POST /api/swizzle/guest/…/send" in caplog.text
    assert [pour["item_id"] for pour in store.data["pours"].values()] == [ids["beer"]]
    assert not store.orders._all  # noqa: SLF001
    for what, seen in {
        "log": caplog.text,
        "events": [one.as_dict() for one in events],
        "states": [one.as_dict() for one in hass.states.async_all()],
        "websocket": [heard, kept],
        "disk": hass_storage[STORAGE_KEY],
        "memory": store.data,
        "backup": outgoing.backup(store.data, {}, "1", dt_util.utcnow()),
    }.items():
        assert NAME not in (seen if isinstance(seen, str) else json.dumps(seen, default=str)), what


def test_nothing_writes_the_queue_to_a_file() -> None:
    """The module keeps to memory: it neither saves nor logs."""
    text = Path(orders.__file__).read_text(encoding="utf-8")
    assert not any(one in text for one in ("logging", "async_changed", "async_fire", "Store("))


# ----- what the host does with it -----------------------------------------------------------------


async def test_made_is_logged_as_any_other_pour(hass, phone, host, store, ids, hass_admin_user) -> None:
    events = async_capture_events(hass, EVENT_POUR_LOGGED)
    order_id = await phone.order(name=NAME)
    assert not store.data["pours"] and store.data["items"][ids["gin"]]["remaining_ml"] == 700
    assert await phone.states() == ["waiting"]

    pour = await host("order/made", order_id=order_id)
    assert store.data["pours"] == {pour["id"]: pour}
    assert (pour["version_id"], pour["bar_id"], pour["servings"], pour["made_by"]) == (NEGRONI, ids["home"], 1, hass_admin_user.id)
    assert (pour["for"], pour["notes"]) == (None, None)
    assert store.data["items"][ids["gin"]]["remaining_ml"] < 700
    await hass.async_block_till_done()
    assert len(events) == 1
    assert await phone.states() == ["ready"]
    # A second tap, on another tablet, logs nothing more.
    assert await host("order/made", order_id=order_id) == "order_gone"
    assert await host("order/decline", order_id=order_id) == "order_gone"
    assert len(store.data["pours"]) == 1


async def test_a_beer_is_served_as_the_panel_says(phone, host, store, ids) -> None:
    pour = await host("order/made", order_id=await phone.order(ids["beer"]), serving="bottle")
    assert (pour["item_id"], pour["serving"]) == (ids["beer"], "bottle")
    assert store.data["items"][ids["beer"]]["count"] == 5


async def test_tap_water_is_only_cleared(phone, host, store) -> None:
    assert await host("order/made", order_id=await phone.order("water", NAME)) is None
    assert store.data["pours"] == {} and not store.orders.waiting()
    assert await phone.states() == ["ready"]


async def test_not_this_one_logs_nothing(phone, host, store) -> None:
    await host("order/decline", order_id=await phone.order())
    assert store.data["pours"] == {} and await phone.states() == ["declined"]


async def test_it_joins_the_evening_that_is_on(phone, host, ids) -> None:
    evening = await host("evening/save", bar_id=ids["home"])
    pour = await host("order/made", order_id=await phone.order())
    assert pour["evening_id"] == evening["id"]


async def test_a_guest_takes_back_only_their_own(phone, page, visitor, store, host) -> None:
    mine = await phone.order()
    other = Phone(visitor, page, "b")
    assert (await other.send(take_back=mine)).status == 200  # and is told nothing
    assert len(store.orders.waiting()) == 1
    await host("order/made", order_id=mine)
    await phone.send(take_back=mine)
    assert await phone.states() == ["ready"]
    again = await phone.order()
    assert (await (await phone.send(take_back=again)).json())["orders"][0]["state"] == "ready"
    assert not store.orders.waiting()


async def test_what_is_deleted_meanwhile_cant_be_made(phone, host, store, ids) -> None:
    order_id = await phone.order(ids["beer"])
    bars.delete_item(store.data, ids["beer"])
    store.async_changed()
    assert await host("order/made", order_id=order_id) == "not_found"
    assert await host("order/decline", order_id=order_id) is None


# ----- the end ---------------------------------------------------------------------------------------


@pytest.mark.parametrize("how", ["end", "again", "time", "unload"])
async def test_the_queue_ends_with_the_page(hass, loaded_entry, phone, page, ids, store, freezer, how) -> None:
    await phone.order(name=NAME)
    if how == "end":
        await page.end()
    elif how == "again":
        await page.start({"orders": True, "menu_id": ids["menu"]})
        assert await phone.states() == []
    elif how == "time":
        freezer.tick(12 * 3600 + 1)
        async_fire_time_changed(hass)
        await hass.async_block_till_done()
    else:
        assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    assert not store.orders._all  # noqa: SLF001


async def test_the_panel_hears_of_an_order_and_reads_only_that(hass_ws_client, phone) -> None:
    client = await hass_ws_client()
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe"})
    await client.receive_json()
    await phone.order()
    assert (await client.receive_json())["event"] == {"orders": True}


@pytest.fixture
def bottle(store, ids) -> dict[str, Any]:
    """The last of the gin went into a bottle of Negroni, two drinks of it."""
    batch = batches.make(store.data, NEGRONI, ids["home"], 2, "ice", 0.05, [], U, dt_util.utcnow())
    store.data["items"][ids["gin"]] |= {"status": "out", "remaining_ml": 0}
    store.async_changed()
    return batch


async def test_a_drink_from_the_bottle_can_be_asked_for_and_is_poured_from_it(phone, host, store, ids, bottle) -> None:
    order_id = await phone.order()
    assert bottle["id"] not in json.dumps(await phone.data())  # which bottle is the household's business
    pour = await host("order/made", order_id=order_id, batch_id=bottle["id"])
    assert (pour["batch_id"], pour["version_id"], pour["servings"], bottle["left"]) == (bottle["id"], NEGRONI, 1, 1)
    assert store.data["items"][ids["gin"]]["remaining_ml"] == 0
    assert await phone.states() == ["ready"]
    # The last one is poured for somebody else meanwhile: it is refused, and the order waits on.
    second = await phone.order()
    batches.save(store.data, bottle["id"], {"left": 0})
    assert await host("order/made", order_id=second, batch_id=bottle["id"]) == "batch_too_few"
    assert [one.id for one in store.orders.waiting()] == [second]
    store.async_changed()
    assert await phone.key(order=NEGRONI) == "order_out"


async def test_only_a_bottle_of_what_was_asked_for(phone, host, store, ids, bottle) -> None:
    beer = await phone.order(ids["beer"])
    assert await host("order/made", order_id=beer, batch_id=bottle["id"]) == "not_found"
    negroni = await phone.order()
    assert await host("order/made", order_id=negroni, batch_id="nothing") == "not_found"
    cellar = bars.save_bar(store.data, {"name": "Cellar"}, None, U)["id"]
    batches.save(store.data, bottle["id"], {"bar_id": cellar})
    assert await host("order/made", order_id=negroni, batch_id=bottle["id"]) == "not_found"
    assert store.data["pours"] == {} and len(store.orders.waiting()) == 2
