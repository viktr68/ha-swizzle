"""What guests ask for on a guest page (SPEC §7b): a queue, for as long as that page is on. Each bar has a
page of its own, so what is asked for at one bar neither counts nor is told of at another.

It is kept in memory and nowhere else, so that no name in it ever has to be cleaned out of a file. The
names leave here in one way: over HTTP, to somebody who is signed in and may act on the order. Not over
the websocket, which Home Assistant can write to its log, nor in an event, an entity or a pour.
"""

from __future__ import annotations

from collections.abc import Container
from dataclasses import dataclass, field
from datetime import datetime
from http import HTTPStatus
from typing import Any
import unicodedata
from uuid import uuid4

from aiohttp import web

from homeassistant.components.http import KEY_HASS, KEY_HASS_USER, HomeAssistantView
from homeassistant.core import HomeAssistant, callback
from homeassistant.util import dt as dt_util

from . import access
from .const import DOMAIN
from .guest import KEY, GuestError
from .matching import WATER
from .messages import SwizzleError, error_body

URL = f"/api/{DOMAIN}/orders"

WAITING = "waiting"
READY = "ready"
DECLINED = "declined"

WAITING_FOR_ONE = 3  # phone
FROM_ONE = 20
WAITING_IN_ALL = 40
IN_ALL = 300  # while the page is on
LONGEST_NAME = 30


def clean_name(value: Any) -> str | None:
    """A first name as one line of plain text: without line breaks, and without what can't be seen or
    turns the text around it. ValueError when it isn't text, or is longer than a first name."""
    if value is None:
        return None
    # The phone keeps to this too, so anything longer didn't come from the page.
    if not isinstance(value, str) or len(value) > LONGEST_NAME:
        raise ValueError("name")
    # "C": control, format, surrogate, private and unassigned; "Z": spaces of every kind.
    kinds = ((one, unicodedata.category(one)[0]) for one in unicodedata.normalize("NFC", value))
    plain = "".join(" " if kind == "Z" or one in "\t\r\n" else one for one, kind in kinds if kind != "C" or one in "\t\r\n")
    return " ".join(plain.split()) or None


@dataclass
class Order:
    """One drink, or one thing served as it is, somebody would like."""

    bar_id: str  # whose page it was asked for on
    visitor: str
    entry_id: str  # as on the guest page: a version, an item, or tap water
    key: str  # "version_id" or "item_id"; for tap water "ingredient_id"
    at: datetime
    name: str | None = field(default=None, repr=False)
    id: str = field(default_factory=lambda: uuid4().hex)
    state: str = WAITING


class Orders:
    """The queues of all the pages. Empty while no page that takes orders is on."""

    def __init__(self) -> None:
        self._all: dict[str, Order] = {}

    @callback
    def _forget(self, gone: list[Order]) -> bool:
        for one in gone:
            del self._all[one.id]
        return any(one.state == WAITING for one in gone)

    @callback
    def clear(self, bar_id: str) -> bool:
        """The page at a bar ended: forget what was asked for there. True when anything was waiting."""
        return self._forget(self._at(bar_id))

    @callback
    def keep(self, bar_ids: Container[str]) -> bool:
        """Forget what was asked for at any other bar: there is no page there any more. True as above."""
        return self._forget([one for one in self._all.values() if one.bar_id not in bar_ids])

    def _at(self, bar_id: str) -> list[Order]:
        return [one for one in self._all.values() if one.bar_id == bar_id]

    def waiting(self) -> list[Order]:
        """What is waiting at any bar, the oldest first."""
        return [one for one in self._all.values() if one.state == WAITING]

    def of(self, bar_id: str, visitor: str) -> list[Order]:
        """What one phone asked for on a bar's page, and how it went."""
        return [one for one in self._at(bar_id) if one.visitor == visitor]

    @callback
    def add(self, bar_id: str, visitor: str, entry_id: str, key: str, name: str | None) -> Order:
        theirs, there = self.of(bar_id, visitor), self._at(bar_id)
        if len([one for one in theirs if one.state == WAITING]) >= WAITING_FOR_ONE:
            raise GuestError("order_wait")
        if len(theirs) >= FROM_ONE:
            raise GuestError("order_enough")
        if len([one for one in there if one.state == WAITING]) >= WAITING_IN_ALL or len(there) >= IN_ALL:
            raise GuestError("order_full")
        order = Order(bar_id, visitor, entry_id, key, dt_util.utcnow(), name)
        self._all[order.id] = order
        return order

    @callback
    def take_back(self, bar_id: str, visitor: str, order_id: str) -> None:
        """The guest changed their mind. One that isn't waiting any more stays as it is."""
        self._forget([one for one in self.of(bar_id, visitor) if one.id == order_id and one.state == WAITING])

    def get(self, order_id: str) -> Order:
        """One that is waiting; somebody else may have been quicker."""
        if (order := self._all.get(order_id)) is None or order.state != WAITING:
            raise SwizzleError("order_gone")
        return order

    @callback
    def settle(self, order: Order, state: str) -> None:
        """It leaves the queue, and the name with it."""
        order.state = state
        order.name = None

    def told(self, bar_ids: Container[str]) -> list[dict[str, Any]]:
        """What is waiting at these bars, for the panel."""
        return [
            {
                "id": one.id,
                **dict.fromkeys(("version_id", "item_id", "ingredient_id")),
                one.key: one.entry_id,
                "bar_id": one.bar_id,
                "name": one.name,
                "at": one.at.isoformat(timespec="seconds"),
            }
            for one in self.waiting()
            if one.bar_id in bar_ids
        ]


def key_of(shown: dict[str, Any]) -> tuple[str, str]:
    """What something on the guest page is ordered by: `shown` is one of menus.shown."""
    if shown["version_id"] is not None:
        return "version_id", shown["version_id"]
    if shown["item_id"] is not None:
        return "item_id", shown["item_id"]
    return "ingredient_id", WATER


class OrdersView(HomeAssistantView):
    """GET the queue, with the names in it, for who may act on it."""

    url = URL
    name = f"api:{DOMAIN}:orders"
    requires_auth = True

    async def get(self, request: web.Request) -> web.Response:
        hass = request.app[KEY_HASS]
        entries = hass.config_entries.async_loaded_entries(DOMAIN)
        if not entries:
            return web.json_response(error_body("not_loaded"), status=HTTPStatus.SERVICE_UNAVAILABLE)
        store = entries[0].runtime_data.store
        if access.is_read_only(store.data["settings"], request[KEY_HASS_USER]):
            return web.json_response(error_body("read_only"), status=HTTPStatus.FORBIDDEN)
        pages = hass.data.get(KEY)
        return self.json(store.orders.told(pages.live() if pages else ()), headers={"Cache-Control": "no-store"})


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the view once per HA run."""
    hass.http.register_view(OrdersView())
