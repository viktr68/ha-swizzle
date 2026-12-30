"""A guest page at each of two bars at the same time (SPEC §7b): they have nothing to do with each other.

What one page is by itself is in test_guest.py, test_guest_menu.py, test_orders.py and test_blinds.py.
"""

from __future__ import annotations

from datetime import timedelta
import json
import logging
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import async_capture_events, async_fire_time_changed

from homeassistant.const import MATCH_ALL
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.swizzle import bars, guest, menus, orders, photos
from custom_components.swizzle.const import DOMAIN, STORAGE_KEY

from .pages import OnePage

BASE = f"/api/{DOMAIN}"
NOT_FOUND = (404, "404: Not Found")
U = "u1"
ALL = {"orders": True, "blind": True}
# In everything that is about the one bar and nothing of the other, so that one search finds what got across.
UP, DOWN = "Quagga", "Okapi"


class Phone:
    """A guest's phone. The same one, with the same id, can open both pages."""

    def __init__(self, client: Any, page: OnePage, name: str = "a") -> None:
        self.client, self.code, self.headers = client, page.running()["code"], {guest.VISITOR_HEADER: name * 22}

    async def get(self, tail: str = "/data") -> tuple[int, str]:
        response = await self.client.get(f"{BASE}/guest/{self.code}{tail}", headers=self.headers)
        return response.status, await response.text()

    async def data(self) -> dict[str, Any]:
        return json.loads((await self.get())[1])

    async def send(self, **what: Any) -> Any:
        """The answer; the key of the refusal, or the status."""
        response = await self.client.post(f"{BASE}/guest/{self.code}/send", json=what, headers=self.headers)
        if response.status == 409:
            return (await response.json())["error"]
        return await response.json() if response.status == 200 else response.status


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


def _with_photo(store, folder, item_id: str) -> str:
    """A picture of something served, made by hand: what matters is which page it can be had from."""
    photo_id = f"{len(store.data['photos']):032x}"
    folder.mkdir(exist_ok=True)
    for name in ("", "_s"):
        (folder / f"{photo_id}{name}.jpg").write_bytes(b"a picture")
    store.data["photos"][photo_id] = {
        "id": photo_id, "created_at": dt_util.utcnow().isoformat(), "created_by": U, "placed": True,
        "file": f"{photo_id}.jpg", "thumb": f"{photo_id}_s.jpg",
    }  # fmt: skip
    store.data["items"][item_id]["photo_ids"] = [photo_id]
    return photo_id


@pytest.fixture
def ids(store, tmp_path, monkeypatch) -> dict[str, dict[str, Any]]:
    """Two bars with two beers each, a picture and a menu, and what a Negroni takes at the first."""
    monkeypatch.setattr(photos, "directory", lambda _: tmp_path / "photos")
    data, found = store.data, {}
    first = next(iter(data["bars"]))
    second = bars.save_bar(data, {"name": f"{DOWN} bar"}, None, U)["id"]
    bars.save_bar(data, {"name": f"{UP} bar"}, first, U)
    for bar_id, word in ((first, UP), (second, DOWN)):
        add = lambda ingredient_id, bar_id=bar_id, **more: bars.add_item(data, {"bar_id": bar_id, "ingredient_id": ingredient_id, **more}, U)["id"]  # noqa: E731
        beers = [add("ipa", label=f"{word} {n}", serve=True) for n in ("ale", "stout")]
        entries = [{"item_id": one} for one in beers]
        menu = menus.save(data, {"name": f"{word} menu", "entries": entries, "bar_id": bar_id}, None, U)
        found[word] = {"bar": bar_id, "beers": beers, "menu": menu["id"], "photo": _with_photo(store, tmp_path / "photos", beers[0])}
    for one in ("gin", "sweet_vermouth", "campari"):
        bars.add_item(data, {"bar_id": first, "ingredient_id": one}, U)
    store.async_changed()
    return found


@pytest.fixture
async def up(hass: HomeAssistant, ids) -> OnePage:
    page = OnePage(hass, ids[UP]["bar"])
    await page.start({**ALL, "menu_id": ids[UP]["menu"]})
    return page


@pytest.fixture
async def down(hass: HomeAssistant, ids) -> OnePage:
    page = OnePage(hass, ids[DOWN]["bar"])
    await page.start({**ALL, "menu_id": ids[DOWN]["menu"]})
    return page


@pytest.fixture
async def visitor(hass_client_no_auth, loaded_entry) -> Any:
    return await hass_client_no_auth()


@pytest.fixture
async def host(hass_ws_client, ids) -> Any:
    client = await hass_ws_client()

    async def send(command: str, **values: Any) -> Any:
        await client.send_json_auto_id({"type": f"{DOMAIN}/{command}", **values})
        reply = await client.receive_json()
        return reply["result"] if reply["success"] else reply["error"].get("translation_key") or reply["error"]["code"]

    return send


@pytest.fixture
async def queue(hass_client) -> Any:
    client = await hass_client()

    async def get() -> list[tuple[str, str | None]]:
        """Which bar each order is for, and from whom."""
        return [(one["bar_id"], one["name"]) for one in await (await client.get(orders.URL)).json()]

    return get


# ----- running side by side -------------------------------------------------------------------------


async def test_each_has_its_own_link_options_and_end(host, up, down, ids, visitor) -> None:
    status = await host("guest_page/start", options={"bar_id": down.place, "menu_id": ids[DOWN]["menu"]}, hours=3)
    assert {one["place"]: (one["options"]["menu_id"], one["options"]["orders"]) for one in status["pages"]} == {
        up.place: (ids[UP]["menu"], True), down.place: (ids[DOWN]["menu"], False),
    }  # fmt: skip
    lasts = {
        one["place"]: dt_util.parse_datetime(one["ends_at"]) - dt_util.parse_datetime(one["started_at"]) for one in status["pages"]
    }
    assert lasts == {up.place: timedelta(hours=12), down.place: timedelta(hours=3)}
    assert up.running()["code"] != down.running()["code"]
    assert not [one for one in (up, down) if one.running()["code"] in json.dumps(status)]
    assert ((await Phone(visitor, up).data())["title"], (await Phone(visitor, down).data())["title"]) == (f"{UP} menu", f"{DOWN} menu")


async def test_starting_and_ending_one_leaves_the_other_alone(host, up, down, visitor) -> None:
    before = dict(up.running())
    there, old = Phone(visitor, up), Phone(visitor, down)
    await host("guest_page/start", options={"bar_id": down.place})
    assert await old.get() == NOT_FOUND  # only the one that gave way
    new = Phone(visitor, down)
    assert ((await there.get())[0], (await new.get())[0]) == (200, 200)
    status = await host("guest_page/end", place=down.place)
    assert [one["place"] for one in status["pages"]] == [up.place]
    assert await new.get() == NOT_FOUND
    assert (up.running(), (await there.get())[0]) == (before, 200)
    # Nor does ending one that isn't there do anything.
    for place in (down.place, "nope", ""):
        assert len((await host("guest_page/end", place=place))["pages"]) == 1


async def test_each_runs_out_by_itself(hass, up, down, visitor, freezer) -> None:
    await down.start(down.running()["options"], hours=3)
    long, short = Phone(visitor, up), Phone(visitor, down)
    for hours, left in ((3, [up.place]), (9, [])):
        freezer.tick(timedelta(hours=hours, seconds=1))
        async_fire_time_changed(hass)
        await hass.async_block_till_done()
        assert list(up.product.load()) == left
        assert ((await long.get())[0], await short.get()) == (200 if left else 404, NOT_FOUND)


async def test_both_outlive_a_restart(hass, loaded_entry, up, down, visitor, hass_storage, freezer) -> None:
    await down.start(down.running()["options"], hours=3)
    phones = [Phone(visitor, one) for one in (up, down)]
    assert set(hass_storage[STORAGE_KEY]["data"]["guest_pages"]) == {up.place, down.place}
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    assert [await one.get() for one in phones] == [NOT_FOUND] * 2
    assert await hass.config_entries.async_setup(loaded_entry.entry_id)
    assert [(await one.get())[0] for one in phones] == [200, 200]
    # One that ran out while Home Assistant was off is gone when it is back; the other isn't.
    assert await hass.config_entries.async_unload(loaded_entry.entry_id)
    freezer.tick(timedelta(hours=4))
    assert await hass.config_entries.async_setup(loaded_entry.entry_id)
    assert (await phones[0].get())[0] == 200 and await phones[1].get() == NOT_FOUND
    assert set(hass_storage[STORAGE_KEY]["data"]["guest_pages"]) == {up.place}


async def test_the_link_is_the_one_of_the_bar_that_was_asked_for(hass_client, up, down) -> None:
    client = await hass_client()
    for page in (up, down):
        given = await (await client.get(f"{BASE}/guest_link?place={page.place}")).json()
        assert given == page.links() and page.running()["code"] in given["link"]
    for query in ("", "?place=", "?place=nope"):
        assert (await client.get(f"{BASE}/guest_link{query}")).status == 404


# ----- a guest of one is told nothing of the other -----------------------------------------------------


async def test_nothing_of_the_other_bar_is_in_what_a_guest_gets(host, up, down, ids, visitor) -> None:
    for word, page in ((UP, up), (DOWN, down)):
        await host("blind/start", name=f"{word} test", bar_id=page.place, numbers=[{"item_id": one} for one in ids[word]["beers"]])
        assert await Phone(visitor, page).send(order=ids[word]["beers"][0], name=word)
    # Also with no menu, when a page is whatever there is at its bar.
    for menu in (True, False):
        for word, other, page in ((UP, DOWN, up), (DOWN, UP, down)):
            if not menu:
                await page.start({**ALL, "menu_id": None})
            _, text = await Phone(visitor, page).get()
            assert word in text and other not in text
            theirs = [ids[other]["bar"], ids[other]["photo"], ids[other]["menu"], *ids[other]["beers"]]
            assert not [one for one in theirs if one in text]


async def test_a_picture_only_comes_from_a_page_it_is_on(up, down, ids, visitor) -> None:
    for word, other, page in ((UP, DOWN, up), (DOWN, UP, down)):
        phone = Phone(visitor, page)
        assert await phone.get(f"/photo/{ids[word]['photo']}") == (200, "a picture")
        assert await phone.get(f"/photo/{ids[other]['photo']}") == NOT_FOUND


async def test_nothing_can_be_ordered_from_the_other_bar(up, down, ids, visitor, store) -> None:
    here, there = Phone(visitor, up), Phone(visitor, down)
    for one in (*ids[DOWN]["beers"], "negroni.classic"):
        assert await here.send(order=one) == "order_out"
    # A Negroni can be made at the first bar, not at the second.
    await up.start({**ALL})
    await down.start({**ALL})
    here, there = Phone(visitor, up), Phone(visitor, down)
    assert await there.send(order="negroni.classic") == "order_out"
    assert store.orders.waiting() == []
    assert len((await here.send(order="negroni.classic"))["orders"]) == 1


async def test_what_a_phone_asked_for_at_one_bar_is_unknown_at_the_other(up, down, ids, visitor, store, queue) -> None:
    """Even the same phone, which says the same id at both."""
    here, there = Phone(visitor, up), Phone(visitor, down)
    [order] = (await here.send(order=ids[UP]["beers"][0], name="Kim"))["orders"]
    assert (await there.data())["orders"] == []
    # Nor can it be taken back from there.
    assert await there.send(take_back=order["id"]) == {"orders": []}
    assert await queue() == [(up.place, "Kim")]
    assert await here.send(take_back=order["id"]) == {"orders": []}
    assert await queue() == []


async def test_the_limits_on_orders_are_for_each_page(up, down, ids, visitor, monkeypatch) -> None:
    """A party that asks for too much at one bar keeps nobody waiting at the other."""
    here, there = Phone(visitor, up), Phone(visitor, down)
    beer = ids[UP]["beers"][0]
    for _ in range(orders.WAITING_FOR_ONE):
        assert (await here.send(order=beer))["orders"]
    assert await here.send(order=beer) == "order_wait"
    assert len((await there.send(order=ids[DOWN]["beers"][0]))["orders"]) == 1
    monkeypatch.setattr(orders, "WAITING_IN_ALL", orders.WAITING_FOR_ONE)
    assert await Phone(visitor, up, "b").send(order=beer) == "order_full"
    assert (await Phone(visitor, down, "b").send(order=ids[DOWN]["beers"][0]))["orders"]


async def test_the_queue_says_which_bar_and_goes_with_its_page(hass, up, down, ids, visitor, queue) -> None:
    await Phone(visitor, up).send(order=ids[UP]["beers"][0], name="Kim")
    await Phone(visitor, down).send(order=ids[DOWN]["beers"][0], name="Alex")
    assert await queue() == [(up.place, "Kim"), (down.place, "Alex")]
    await up.end()
    assert await queue() == [(down.place, "Alex")]
    await up.start({**ALL})
    assert await queue() == [(down.place, "Alex")]
    # Starting one again ends the one before it, with what was asked for there.
    await down.start({**ALL})
    assert await queue() == []


async def test_a_blind_test_is_on_the_page_of_its_bar_only(host, up, down, ids, visitor, store) -> None:
    here, there = Phone(visitor, up), Phone(visitor, down)
    numbers = {word: [{"item_id": one} for one in ids[word]["beers"]] for word in (UP, DOWN)}
    first = await host("blind/start", name=UP, bar_id=up.place, numbers=numbers[UP])
    assert (await here.data())["blind"]["id"] == first["id"]
    assert (await there.data())["blind"] is None
    assert await there.send(blind=first["id"], scores=[1, 2]) == "blind_over"
    # One at each, and each page has its own, whichever was set up last.
    second = await host("blind/start", name=DOWN, bar_id=down.place, numbers=numbers[DOWN])
    assert [(await one.data())["blind"]["id"] for one in (here, there)] == [first["id"], second["id"]]
    assert await here.send(blind=second["id"], scores=[1, 2]) == "blind_over"
    assert (await here.send(blind=first["id"], scores=[3, 4]))["blind"]["yours"] == [3, 4]
    assert [len(store.data["blind_tests"][one["id"]]["guests"]) for one in (first, second)] == [1, 0]
    await host("blind/reveal", test_id=first["id"])
    assert [(await one.data())["blind"]["revealed"] for one in (here, there)] == [True, False]
    assert DOWN not in (await here.get())[1] and UP not in (await there.get())[1]


async def test_a_link_only_answers_for_what_its_own_page_takes(up, down, ids, visitor) -> None:
    """What is switched on at one bar is not switched on at the other."""
    await down.start({})
    phone = Phone(visitor, down)
    data = await phone.data()
    assert (data["ordering"], data["orders"], data["blind"]) == (False, [], None)
    assert await phone.send(order=ids[DOWN]["beers"][0]) == 404


async def test_a_page_for_the_home_is_not_opened_by_one_for_everywhere(hass, up, down, visitor, store) -> None:
    """One can be opened from outside: that says nothing about the other."""
    await hass.config.async_update(external_url="https://home.example.com")
    store.data["settings"]["guest_remote"] = True
    await down.start({}, remote=True)
    away = type("Request", (), {"remote": "203.0.113.9"})()
    assert up.pages.open_to(away, up.running()["code"]) is None
    assert up.pages.open_to(away, down.running()["code"]) == down.running()
    # A TV outside can't be let in to the one that stays at home.
    for page, address in ((up, None), (down, down.running()["code"])):
        screen = page.pages.new_screen("203.0.113.9")
        page.let_in(screen["short"])
        given = page.pages.ask(screen["secret"], away)
        assert (address in given["address"]) if address else given is None


async def test_no_code_or_name_is_told_anywhere(hass, up, down, ids, visitor, host, caplog) -> None:
    caplog.set_level(logging.DEBUG)
    events = async_capture_events(hass, MATCH_ALL)
    codes = [one.running()["code"] for one in (up, down)]
    await Phone(visitor, up).send(order=ids[UP]["beers"][0], name="Zebedee")
    replies = [await host(one) for one in ("data", "guest_page/status", "guest_page/view", "access/users")]
    replies.append(await host("guest_page/end", place=down.place))
    states = [one.as_dict() for one in hass.states.async_all()]
    # All but what the test's own store says it would have written to disk.
    ours = [one.getMessage() for one in caplog.records if not one.name.startswith("pytest_homeassistant")]
    said = json.dumps([replies, states, [one.as_dict() for one in events], ours], default=str)
    assert not [one for one in (*codes, "Zebedee") if one in said]


# ----- a TV's short code -----------------------------------------------------------------------------


async def test_a_tv_shows_the_bar_whose_host_typed_its_code(host, up, down, visitor) -> None:
    screens = [await (await visitor.post(f"{BASE}/tv/code")).json() for _ in range(2)]
    assert await host("guest_page/let_in", place=down.place, short=screens[0]["short"]) is None
    assert await host("guest_page/let_in", place=up.place, short=screens[1]["short"]) is None
    # Already given to one bar, it can't be moved to the other.
    assert await host("guest_page/let_in", place=up.place, short=screens[0]["short"]) == "guest_no_screen"
    for screen, page in zip(screens, (down, up), strict=True):
        given = await (await visitor.get(f"{BASE}/tv/code/{screen['secret']}")).json()
        assert given["address"] == f"{BASE}/guest/{page.running()['code']}{guest.LARGE}"


async def test_a_waiting_tv_outlives_the_page_of_another_bar(host, up, down, visitor) -> None:
    waiting, let_in, dropped = [await (await visitor.post(f"{BASE}/tv/code")).json() for _ in range(3)]
    await host("guest_page/let_in", place=up.place, short=let_in["short"])
    await host("guest_page/let_in", place=down.place, short=dropped["short"])
    await down.end()
    ask = [await visitor.get(f"{BASE}/tv/code/{one['secret']}") for one in (waiting, let_in, dropped)]
    assert [one.status for one in ask] == [200, 200, 404]
    assert await ask[0].json() == {"waiting": True}
    assert up.running()["code"] in (await ask[1].json())["address"]
    assert await host("guest_page/let_in", place=down.place, short=waiting["short"]) == "guest_not_running"


# ----- a bar that is put away or deleted -----------------------------------------------------------------


@pytest.mark.parametrize("how", ["away", "deleted"])
async def test_the_page_ends_with_its_bar(host, up, down, ids, visitor, store, queue, how) -> None:
    here, there = Phone(visitor, up), Phone(visitor, down)
    await here.send(order=ids[UP]["beers"][0], name="Kim")
    await there.send(order=ids[DOWN]["beers"][0], name="Alex")
    if how == "away":
        await host("bar/put_away", bar_id=down.place, away=True)
    else:
        for one in ids[DOWN]["beers"]:
            await host("item/delete", item_id=one)
        assert await host("bar/delete", bar_id=down.place) is None
    assert await there.get() == NOT_FOUND
    assert (await here.get())[0] == 200
    assert await queue() == [(up.place, "Kim")]
    assert list(store.data["guest_pages"]) == [up.place]
    assert await host("guest_page/start", options={"bar_id": down.place}) == ("bar_away" if how == "away" else "not_found")
    if how == "away":  # and it doesn't come back with the bar
        await host("bar/put_away", bar_id=down.place, away=False)
        assert await there.get() == NOT_FOUND


# ----- what Vitola is told ----------------------------------------------------------------------------------


async def test_vitola_is_told_of_a_page_only_when_it_is_clear_which(hass, up, down, store) -> None:
    """It has room for one link (SPEC §7b)."""
    pages = hass.data["swizzle_guest_page"]
    none = {"running": False, "remote": False}
    assert (pages.status(), pages.links(), pages.facts("en")) == (none, None, [])
    # Of two, the one that links to it.
    down.running()["options"]["vitola"] = True
    assert (pages.status(), pages.links()) == ({"running": True, "remote": False}, down.links())
    assert {one["name"] for one in pages.facts("en")} == {f"{DOWN} ale", f"{DOWN} stout"}
    up.running()["options"]["vitola"] = True
    assert (pages.status(), pages.links(), pages.facts("en")) == (none, None, [])
    # And of one, that one.
    await down.end()
    up.running()["options"]["vitola"] = False
    assert (pages.status()["running"], pages.links()) == (True, up.links())
    await up.end()
    assert (pages.status(), pages.links()) == (none, None)
