"""The blind taste test (SPEC §7c), also on guests' phones (§7b): what the numbers are is told to nobody
but whoever set it up, until the reveal.
"""

from __future__ import annotations

import json
import logging
from typing import Any
from unittest.mock import patch

import pytest
from pytest_homeassistant_custom_component.common import async_capture_events

from homeassistant.const import MATCH_ALL
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.swizzle import bars, blinds, filed, guest, orders, outgoing, recipes
from custom_components.swizzle.const import DOMAIN
from custom_components.swizzle.messages import SwizzleError

from .pages import OnePage

BASE = f"/api/{DOMAIN}"
CLASSIC = "negroni.classic"
U = "u1"
# The household's own words for what is behind the numbers, so that one search finds any that got out.
FIRST, SECOND = "Quagga", "Okapi"


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


@pytest.fixture
def ids(store) -> dict[str, str]:
    data = store.data
    home = next(iter(data["bars"]))
    line = {"ingredient_id": "gin", "amount": 4, "unit": "cl"}
    own = lambda name: recipes.add_version(data, "negroni", {"name": name, "glass": "rocks", "lines": [line]}, U)["id"]  # noqa: E731
    beer = lambda label: bars.add_item(data, {"bar_id": home, "ingredient_id": "ipa", "label": label, "serve": True}, U)["id"]  # noqa: E731
    found = {"home": home, "one": own(FIRST), "two": own(SECOND), "beer": beer(f"{FIRST} ale"), "other": beer(f"{SECOND} ale")}
    found["gin"] = bars.add_item(data, {"bar_id": home, "ingredient_id": "gin"}, U)["id"]
    store.async_changed()
    return found


def _sender(client) -> Any:
    async def send(command: str, **values: Any) -> Any:
        """What came back, or the key of the refusal."""
        await client.send_json_auto_id({"type": f"{DOMAIN}/{command}", **values})
        reply = await client.receive_json()
        return reply["result"] if reply["success"] else reply["error"].get("translation_key") or reply["error"]["code"]

    return send


async def _user(hass: HomeAssistant, hass_ws_client, name: str, group: str | None = None) -> tuple[str, Any]:
    user = await hass.auth.async_create_user(name, group_ids=[group] if group else None)
    refresh = await hass.auth.async_create_refresh_token(user, "https://example.com/app")
    return user.id, _sender(await hass_ws_client(hass, hass.auth.async_create_access_token(refresh)))


@pytest.fixture
async def host(hass, hass_ws_client, ids) -> tuple[str, Any]:
    """Sets it up. Not an admin, so that being one is no part of it."""
    return await _user(hass, hass_ws_client, "Host")


@pytest.fixture
async def admin(hass_ws_client, ids) -> Any:
    return _sender(await hass_ws_client())


@pytest.fixture
async def looker(hass, hass_ws_client, store) -> tuple[str, Any]:
    """Somebody who may only look."""
    user_id, send = await _user(hass, hass_ws_client, "Looker")
    store.data["settings"]["read_only_users"] = [user_id]
    return user_id, send


def _versions(ids) -> list[dict[str, str]]:
    return [{"version_id": one} for one in (ids["one"], CLASSIC, ids["two"])]


@pytest.fixture
async def test_id(host, ids) -> str:
    return (await host[1]("blind/start", name="Which is best?", numbers=_versions(ids)))["id"]


async def _told(send, test_id: str) -> dict[str, Any]:
    return next(one for one in (await send("data"))["blind_tests"] if one["id"] == test_id)


# ----- setting one up ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "numbers",
    [
        [],
        [{"version_id": "one"}],
        [{"version_id": "one"}, {"version_id": "one"}],
        [{"version_id": "one"}, {"item_id": "beer"}],
        [{"version_id": "one"}, {}],
        [{"version_id": "one", "item_id": "beer"}, {"version_id": "two"}],
        [{"version_id": "one"}, {"version_id": "daiquiri.classic"}],  # two drinks
        [{"item_id": "beer"}, {"item_id": "gin"}],  # not served as it is
    ],
)
async def test_what_cant_be_one(host, ids, store, numbers) -> None:
    there = [{key: ids.get(one, one) for key, one in number.items()} for number in numbers]
    assert await host[1]("blind/start", numbers=there) == "blind_numbers"
    assert store.data["blind_tests"] == {}


async def test_what_isnt_there_or_is_too_much(host, ids, store) -> None:
    assert await host[1]("blind/start", numbers=[{"item_id": ids["beer"]}, {"item_id": "nope"}]) == "not_found"
    line = {"ingredient_id": "gin", "amount": 4, "unit": "cl"}
    more = [recipes.add_version(store.data, "negroni", {"name": str(n), "glass": "rocks", "lines": [line]}, U)["id"] for n in range(5)]
    assert await host[1]("blind/start", numbers=[{"version_id": one} for one in more]) == "blind_numbers"
    assert (await host[1]("blind/start", numbers=[{"version_id": one} for one in more[:4]]))["count"] == 4


async def test_it_is_held_at_a_bar(host, ids, store) -> None:
    """Which is the one whose guest page has it (SPEC §7b). The first in use, unless another is said."""
    data, numbers = store.data, [{"item_id": ids["beer"]}, {"item_id": ids["other"]}]
    cart, cellar = (bars.save_bar(data, {"name": name}, None, U)["id"] for name in ("Cart", "Cellar"))
    bars.put_away(data, cellar, True)
    assert (await host[1]("blind/start", numbers=numbers))["bar_id"] == ids["home"]
    test = await host[1]("blind/start", numbers=numbers, bar_id=cart)
    assert test["bar_id"] == cart
    assert await host[1]("blind/start", numbers=numbers, bar_id=cellar) == "bar_away"
    assert await host[1]("blind/start", numbers=numbers, bar_id="nope") == "not_found"
    # It outlives its bar, and is then on no page.
    assert await host[1]("bar/delete", bar_id=cart) is None
    assert (await _told(host[1], test["id"]))["bar_id"] is None


async def test_it_logs_nothing_and_takes_nothing(host, ids, store) -> None:
    before = json.dumps({key: store.data[key] for key in ("items", "pours")})
    test = await host[1]("blind/start", numbers=[{"item_id": ids["beer"]}, {"item_id": ids["other"]}])
    await host[1]("blind/reveal", test_id=test["id"])
    assert json.dumps({key: store.data[key] for key in ("items", "pours")}) == before


# ----- until the reveal ---------------------------------------------------------------------------


async def test_what_anyone_else_is_told(host, admin, looker, ids, test_id) -> None:
    """The whole of it, field by field: a new one is a decision, made in SPEC §7c first."""
    for send in (admin, looker[1]):
        told = await _told(send, test_id)
        assert told.pop("created_at")
        assert told == {
            "id": test_id, "name": "Which is best?", "bar_id": ids["home"], "created_by": host[0], "revealed_at": None, "count": 3, "scored": 0,
            "yours": None, "numbers": None, "scores": None, "guests": [],
        }  # fmt: skip
    mine = await _told(host[1], test_id)
    assert [one["version_id"] is not None for one in mine["numbers"]] == [True] * 3


@pytest.mark.parametrize("kind", ["versions", "items"])
async def test_the_server_tells_nobody_else(
    hass: HomeAssistant, hass_client, hass_client_no_auth, hass_ws_client, host, looker, ids, store, kind, caplog
) -> None:
    """Every way out there is, with a test that everybody scored: what the panel gets, the guest page, a
    backup, the sensors, the events, the actions, and the log."""
    caplog.set_level(logging.DEBUG)
    client = await hass_ws_client()
    admin = _sender(client)
    events = async_capture_events(hass, MATCH_ALL)
    before = await admin("data")
    # That a page is live is told (SPEC §8d), and nothing of what is on it.
    live = "binary_sensor.swizzle_bar_guest_page"
    states = [one.as_dict() for one in hass.states.async_all() if one.entity_id != live]
    page = OnePage(hass)
    await page.start({"blind": True, "leave_out": ["beer"]})
    numbers = _versions(ids)[::2] if kind == "versions" else [{"item_id": ids["beer"]}, {"item_id": ids["other"]}]
    # The log of the one who set it up holds what they sent; it is everybody else's answers that count.
    caplog.set_level(logging.INFO, logger="homeassistant.components.websocket_api.http.connection")
    test = await host[1]("blind/start", name="Which?", numbers=numbers)
    caplog.set_level(logging.DEBUG, logger="homeassistant.components.websocket_api.http.connection")

    guests = await hass_client_no_auth()
    at, headers = f"{BASE}/guest/{page.running()['code']}", {guest.VISITOR_HEADER: "a" * 22}
    sent = await guests.post(f"{at}/send", json={"blind": test["id"], "scores": [2, 4.5]}, headers=headers)
    http = [await one.text() for one in (sent, await guests.get(f"{at}/data", headers=headers))]
    assert sent.status == 200 and json.loads(http[1])["blind"]["yours"] == [2, 4.5]
    replies = [await looker[1]("blind/score", test_id=test["id"], scores=[3, None])]
    commands = ("data", "builtin", "guest_page/status", "guest_page/view", "access/users")
    replies += [await admin(one) for one in commands]
    replies += [await admin("guest_page/view", options={"blind": True, "leave_out": ["beer"]})]
    # What they try is refused without saying what it is about.
    for command, more in {"blind/reveal": {}, "blind/write_down": {"scores": [1, 2]}, "blind/strike_out": {"guest_id": "x"}}.items():
        replies.append(await admin(command, test_id=test["id"], **more))
        assert replies[-1] == "blind_not_yours"
    signed_in = await hass_client()
    http += [await (await signed_in.get(orders.URL)).text(), await (await signed_in.get(f"{BASE}/export/backup?photos=0")).text()]
    await hass.async_block_till_done()

    # The bar and the recipes are everybody's to see, so what would tell is anything that wasn't there
    # before, and which of them this is about.
    after = next(one for one in replies if isinstance(one, dict) and "blind_tests" in one)
    assert {key: value for key, value in after.items() if key not in ("blind_tests", "people")} == {
        key: value for key, value in before.items() if key not in ("blind_tests", "people")
    }
    secrets = (FIRST, SECOND, "negroni", "ipa", *(one for number in numbers for one in number.values()))
    seen = {
        "websocket": json.dumps([after["blind_tests"], after["people"]]),
        "guest page": json.dumps([json.loads(one)["blind"] for one in http[:2]]),
        "view": json.dumps(replies[6]["blind"]),
        "orders": http[2],
        "events": json.dumps([one.as_dict() for one in events if one.event_type != "state_changed"], default=str),
    }
    for what, text in seen.items():
        assert not [one for one in secrets if one.lower() in text.lower()], what
    # And nothing anywhere speaks of the test itself but in the forms above.
    assert test["id"] not in http[3]
    assert [one.as_dict() for one in hass.states.async_all() if one.entity_id != live] == states
    assert dict(hass.states.get(live).attributes) == {"friendly_name": "Bar Guest page"}
    assert all(test["id"] not in str(one.as_dict()) for one in events)


async def test_nobody_else_is_told_who_gave_what(host, admin, looker, test_id) -> None:
    await looker[1]("blind/score", test_id=test_id, scores=[1, 2, 3])
    await host[1]("blind/write_down", test_id=test_id, name="Kim", scores=[5, None, 4])
    for send in (admin, looker[1]):
        told = await _told(send, test_id)
        assert (told["scored"], told["scores"], told["guests"]) == (2, None, [])
    assert (await _told(looker[1], test_id))["yours"] == [1, 2, 3]
    mine = await _told(host[1], test_id)
    assert (mine["scores"], [one["name"] for one in mine["guests"]]) == (None, ["Kim"])


async def test_an_admin_gets_no_answers_from_a_backup(host, ids, store, test_id) -> None:
    done = (await host[1]("blind/start", numbers=_versions(ids)))["id"]
    await host[1]("blind/reveal", test_id=done)
    doc = json.loads(json.dumps(outgoing.backup(store.data, {}, "1", dt_util.utcnow())))
    assert set(doc["data"]["blind_tests"]) == {done} and set(store.data["blind_tests"]) == {done, test_id}
    # Nor by putting one in a file: it isn't read.
    doc["data"]["blind_tests"] = json.loads(json.dumps(store.data["blind_tests"]))
    assert set(filed.backup(doc)[0]["blind_tests"]) == {done}


# ----- scores -----------------------------------------------------------------------------------------


async def test_everybody_scores_but_whoever_set_it_up(host, admin, looker, store, test_id, hass_admin_user) -> None:
    assert await host[1]("blind/score", test_id=test_id, scores=[1, 2, 3]) == "blind_knows"
    assert await admin("blind/score", test_id=test_id, scores=[4, 4.5, None]) is None
    assert await looker[1]("blind/score", test_id=test_id, scores=[1, 2, 3]) is None
    assert await looker[1]("blind/score", test_id=test_id, scores=[2, 2, 3]) is None  # thought again
    assert store.data["blind_tests"][test_id]["scores"] == {hass_admin_user.id: [4, 4.5, None], looker[0]: [2, 2, 3]}
    await admin("blind/score", test_id=test_id, scores=[None, None, None])
    assert store.data["blind_tests"][test_id]["scores"] == {looker[0]: [2, 2, 3]}
    assert await admin("blind/score", test_id=test_id, scores=[1, 2]) == "blind_numbers"
    for bad in ([6, 1, 1], [0, 1, 1], [1.3, 1, 1], ["5", 1, 1], [True, 1, 1], 5):
        assert await admin("blind/score", test_id=test_id, scores=bad) == "invalid_format"


async def test_a_read_only_user_scores_and_no_more(looker, ids, test_id) -> None:
    send = looker[1]
    assert await send("blind/start", numbers=_versions(ids)) == "read_only"
    for command, more in {"reveal": {}, "delete": {}, "write_down": {"scores": [1, 1, 1]}, "strike_out": {"guest_id": "x"}}.items():
        assert await send(f"blind/{command}", test_id=test_id, **more) == "read_only"


async def test_the_host_writes_down_what_guests_say(host, store, test_id) -> None:
    send, test = host[1], store.data["blind_tests"][test_id]
    await send("blind/write_down", test_id=test_id, name=" Kim ", scores=[5, 4, 3])
    await send("blind/write_down", test_id=test_id, scores=[1, None, 1])
    kim, nameless = test["guests"]
    assert (kim["name"], kim["scores"], nameless["name"]) == ("Kim", [5, 4, 3], None)
    await send("blind/write_down", test_id=test_id, guest_id=kim["id"], name="Kim", scores=[5, 5, 3])
    assert kim["scores"] == [5, 5, 3] and len(test["guests"]) == 2
    await send("blind/strike_out", test_id=test_id, guest_id=nameless["id"])
    assert test["guests"] == [kim]
    assert await send("blind/write_down", test_id=test_id, guest_id="nope", scores=[1, 1, 1]) == "not_found"
    with patch.object(blinds, "MOST_WRITTEN", 1):
        assert await send("blind/write_down", test_id=test_id, scores=[1, 1, 1]) == "blind_enough"


# ----- the reveal ------------------------------------------------------------------------------------------


async def test_after_the_reveal_everybody_sees_everything(host, admin, looker, ids, store, test_id) -> None:
    await looker[1]("blind/score", test_id=test_id, scores=[1, 2, 3])
    await host[1]("blind/write_down", test_id=test_id, name="Kim", scores=[5, 4, None])
    assert await admin("blind/reveal", test_id=test_id) == "blind_not_yours"
    rated = json.dumps(store.data["pours"])
    await host[1]("blind/reveal", test_id=test_id)
    data = await looker[1]("data")
    told = next(one for one in data["blind_tests"] if one["id"] == test_id)
    assert [one["version_id"] for one in told["numbers"]] == [ids["one"], CLASSIC, ids["two"]]
    assert told["scores"] == {looker[0]: [1, 2, 3]} and told["guests"][0]["name"] == "Kim"
    assert data["people"][looker[0]] == "Looker"
    assert json.dumps(store.data["pours"]) == rated  # no rating of the drink
    # It is final.
    assert await looker[1]("blind/score", test_id=test_id, scores=[5, 5, 5]) == "blind_over"
    assert await host[1]("blind/reveal", test_id=test_id) == "blind_over"
    assert await host[1]("blind/write_down", test_id=test_id, scores=[1, 1, 1]) == "blind_over"
    # And the winner can be the house version.
    assert (await admin("drink/house", version_id=ids["two"]))["house_version_id"] == ids["two"]


async def test_who_deletes_one(hass, hass_ws_client, host, admin, ids, store) -> None:
    other = (await _user(hass, hass_ws_client, "Other"))[1]
    start = lambda: host[1]("blind/start", numbers=_versions(ids))  # noqa: E731
    first, second, third = [(await start())["id"] for _ in range(3)]
    assert await other("blind/delete", test_id=first) == "blind_not_yours"
    assert await admin("blind/delete", test_id=first) is None
    assert await host[1]("blind/delete", test_id=second) is None
    await host[1]("blind/reveal", test_id=third)
    assert await other("blind/delete", test_id=third) is None
    assert store.data["blind_tests"] == {}


# ----- what is deleted meanwhile ------------------------------------------------------------------------------


def test_what_is_deleted_keeps_its_name(store, ids) -> None:
    data = store.data
    own = recipes.add_drink(data, {"name": "Mine"}, {"name": "First", "glass": "coupe", "lines": [{"ingredient_id": "gin", "amount": 4, "unit": "cl"}]}, U)["id"]
    version = {"name": "Second", "glass": "coupe", "lines": [{"ingredient_id": "gin", "amount": 5, "unit": "cl"}]}
    ways = [recipes.versions_of(data, own)[0]["id"], recipes.add_version(data, own, version, U)["id"]]
    test = blinds.start(data, {"numbers": [{"version_id": one} for one in ways]}, U)
    beers = blinds.start(data, {"numbers": [{"item_id": ids["beer"]}, {"item_id": ids["other"]}]}, U)
    recipes.delete_version(data, ways[1])
    assert (test["numbers"][1]["version_id"], test["numbers"][1]["gone"]) == (None, {"version": "Second"})
    recipes.delete_drink(data, own)
    assert test["numbers"][0] == {"version_id": None, "drink_id": None, "item_id": None, "gone": {"version": "First", "drink": "Mine"}}
    bars.delete_item(data, ids["beer"])
    assert beers["numbers"][0]["gone"]["label"] == f"{FIRST} ale"
    names = blinds.Names(data, "en")
    for one in (test, beers):
        blinds.reveal(data, one["id"], U, dt_util.utcnow())
        told = blinds.for_guests(one, names, None)
        assert all(number["name"] for number in told["numbers"])
    assert blinds.for_guests(test, names, None)["drink"] == "Mine"
    # And a file with it in is put back whole.
    doc = json.loads(json.dumps(outgoing.backup(data, {}, "1", dt_util.utcnow())))
    assert filed.backup(doc)[0]["blind_tests"] == data["blind_tests"]


def test_a_bottle_that_is_merged_is_the_other_one(store, ids) -> None:
    data = store.data
    cart = bars.save_bar(data, {"name": "Cart"}, None, U)["id"]
    same = bars.add_item(data, {"bar_id": cart, "ingredient_id": "ipa", "label": f"{FIRST} ale", "serve": True}, U)["id"]
    test = blinds.start(data, {"numbers": [{"item_id": ids["beer"]}, {"item_id": ids["other"]}]}, U)
    bars.move_item(data, ids["beer"], cart, None, U)
    assert test["numbers"][0]["item_id"] in (same, ids["beer"]) and test["numbers"][0]["gone"] is None
    assert test["numbers"][0]["item_id"] in data["items"]


def test_an_own_ingredient_stays_while_a_test_speaks_of_it(store, ids) -> None:
    data = store.data
    sour = bars.save_ingredient(data, {"name": "Sour beer", "parent_id": "ipa"}, None, U)["id"]
    item = bars.add_item(data, {"bar_id": ids["home"], "ingredient_id": sour, "serve": True}, U)["id"]
    blinds.start(data, {"numbers": [{"item_id": item}, {"item_id": ids["other"]}]}, U)
    bars.delete_item(data, item)
    with pytest.raises(SwizzleError, check=lambda err: err.key == "ingredient_in_use"):
        bars.delete_ingredient(data, sour)


# ----- on guests' phones ---------------------------------------------------------------------------------------


class Phone:
    def __init__(self, client: Any, page: OnePage, name: str = "a") -> None:
        self.client, self.page, self.headers = client, page, {guest.VISITOR_HEADER: name * 22}

    async def _call(self, method: str, tail: str, **more: Any) -> Any:
        url = f"{BASE}/guest/{self.page.running()['code']}/{tail}"
        return await getattr(self.client, method)(url, headers=self.headers, **more)

    async def test(self) -> dict[str, Any] | None:
        return (await (await self._call("get", "data")).json())["blind"]

    async def score(self, test_id: str, scores: Any, **more: Any) -> str | int:
        """The key of the refusal, or the status."""
        response = await self._call("post", "send", json={"blind": test_id, "scores": scores, **more})
        return (await response.json())["error"] if response.status == 409 else response.status


@pytest.fixture
async def phone(hass, hass_client_no_auth, ids) -> Phone:
    page = OnePage(hass)
    client = await hass_client_no_auth()
    await page.start({"blind": True})
    return Phone(client, page)


async def test_a_page_without_the_switch_says_nothing_of_a_test(phone, test_id) -> None:
    await phone.page.start({})
    assert await phone.test() is None
    assert await phone.score(test_id, [1, 2, 3]) == 404
    await phone.page.start({"orders": True})
    assert await phone.test() is None
    assert await phone.score(test_id, [1, 2, 3]) == 400


async def test_guests_score_on_their_own_phone(phone, host, store, test_id) -> None:
    assert await phone.test() == {
        "id": test_id, "name": "Which is best?", "count": 3, "scored": 0, "revealed": False, "drink": None, "numbers": [], "yours": None,
    }  # fmt: skip
    assert await phone.score(test_id, [1, 2, 3]) == 200
    assert await phone.score(test_id, [1, 2, 5]) == 200  # thought again
    other = Phone(phone.client, phone.page, "b")
    assert await other.score(test_id, [None, 4, 4]) == 200
    assert ((await other.test())["yours"], (await other.test())["scored"]) == ([None, 4, 4], 2)
    kept = store.data["blind_tests"][test_id]["guests"]
    assert [(one["name"], one["scores"], one["phone"]) for one in kept] == [(None, [1, 2, 5], True), (None, [None, 4, 4], True)]
    assert "a" * 22 not in json.dumps(kept)  # nor anything of the phone itself
    # The host is told how many, and can't change them.
    assert (await _told(host[1], test_id))["guests"] == []
    assert await host[1]("blind/write_down", test_id=test_id, guest_id=kept[0]["id"], scores=[5, 5, 5]) == "not_found"
    await host[1]("blind/strike_out", test_id=test_id, guest_id=kept[0]["id"])
    assert len(store.data["blind_tests"][test_id]["guests"]) == 2


async def test_the_reveal_on_the_guest_page(phone, host, looker, test_id) -> None:
    await phone.score(test_id, [1, 2, None])
    await looker[1]("blind/score", test_id=test_id, scores=[2, 2, None])
    await host[1]("blind/write_down", test_id=test_id, name="Kim", scores=[5, 4.5, None])
    await host[1]("blind/reveal", test_id=test_id)
    told = await phone.test()
    assert (told["revealed"], told["drink"], told["yours"]) == (True, "Negroni", [1, 2, None])
    assert told["numbers"] == [
        {"name": FIRST, "average": 2.7, "scores": 3},
        {"name": "Classic", "average": 2.8, "scores": 3},
        {"name": SECOND, "average": None, "scores": 0},
    ]
    assert "Kim" not in json.dumps(told) and "Looker" not in json.dumps(told)
    assert await phone.score(test_id, [5, 5, 5]) == "blind_over"


async def test_which_test_is_on_the_page(phone, host, ids, freezer) -> None:
    first = (await host[1]("blind/start", name="First", numbers=_versions(ids)))["id"]
    freezer.tick(60)
    second = (await host[1]("blind/start", name="Second", numbers=_versions(ids)))["id"]
    assert (await phone.test())["name"] == "Second"  # the one set up last
    assert await phone.score(first, [1, 2, 3]) == "blind_over"
    await host[1]("blind/reveal", test_id=second)
    assert (await phone.test())["revealed"]
    # One that was over before the page was on isn't news, and one nobody revealed goes after a day.
    freezer.tick(60)
    await phone.page.start({"blind": True})
    assert (await phone.test())["name"] == "First"
    await phone.page.start({"blind": True}, hours=24)
    freezer.tick(23 * 3600 + 3500)
    assert await phone.test() is None


@pytest.mark.parametrize("scores", [None, [], [1, 2], [1, 2, 3, 4], [1, 2, 9], [1, 2, "3"], [1, 2, True], {"0": 1}, [1, 2, [3]]])
async def test_a_score_of_the_wrong_shape(phone, store, test_id, scores) -> None:
    assert await phone.score(test_id, scores) == 400
    assert store.data["blind_tests"][test_id]["guests"] == []


async def test_a_score_holds_nothing_else(phone, store, test_id) -> None:
    assert await phone.score(test_id, [1, 2, 3], name="Kim") == 400
    assert await phone.score("nope", [1, 2, 3]) == "blind_over"
    with patch.object(blinds, "MOST_PHONES", 1):
        assert await phone.score(test_id, [1, 2, 3]) == 200
        assert await Phone(phone.client, phone.page, "b").score(test_id, [1, 2, 3]) == "blind_enough"
        assert await phone.score(test_id, [3, 2, 3]) == 200
    assert len(store.data["blind_tests"][test_id]["guests"]) == 1
