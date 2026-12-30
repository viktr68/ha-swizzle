"""What guests ask for on the guest page (SPEC §7b): a queue, for as long as that page is on.

It is kept in memory and nowhere else, so that no name in it ever has to be cleaned out of a file. The
names leave here in one way: over HTTP, to somebody who is signed in and may act on the order. Not over
the websocket, which Home Assistant can write to its log, nor in an event, an entity or a pour.
"""

from __future__ import annotations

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
IN_ALL = 300  # while a page is on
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

    entry_id: str  # as on the guest page: a version, an item, or tap water
    key: str  # "version_id" or "item_id"; for tap water "ingredient_id"
    bar_id: str
    visitor: str
    at: datetime
    name: str | None = field(default=None, repr=False)
    id: str = field(default_factory=lambda: uuid4().hex)
    state: str = WAITING


class Orders:
    """The queue. Empty while no page that takes orders is on."""

    def __init__(self) -> None:
        self._all: dict[str, Order] = {}

    @callback
    def clear(self) -> bool:
        """Forget everything. True when anything was waiting."""
        waiting = bool(self.waiting())
        self._all.clear()
        return waiting

    def waiting(self) -> list[Order]:
        """What is waiting, the oldest first."""
        return [one for one in self._all.values() if one.state == WAITING]

    def of(self, visitor: str) -> list[Order]:
        """What one phone asked for, and how it went."""
        return [one for one in self._all.values() if one.visitor == visitor]

    @callback
    def add(self, visitor: str, entry_id: str, key: str, bar_id: str, name: str | None) -> Order:
        theirs = self.of(visitor)
        if len([one for one in theirs if one.state == WAITING]) >= WAITING_FOR_ONE:
            raise GuestError("order_wait")
        if len(theirs) >= FROM_ONE:
            raise GuestError("order_enough")
        if len(self.waiting()) >= WAITING_IN_ALL or len(self._all) >= IN_ALL:
            raise GuestError("order_full")
        order = Order(entry_id, key, bar_id, visitor, dt_util.utcnow(), name)
        self._all[order.id] = order
        return order

    @callback
    def take_back(self, visitor: str, order_id: Any) -> None:
        """The guest changed their mind. One that isn't waiting any more stays as it is."""
        order = self._all.get(order_id) if isinstance(order_id, str) else None
        if order is not None and order.visitor == visitor and order.state == WAITING:
            del self._all[order_id]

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

    def told(self) -> list[dict[str, Any]]:
        """The queue for the panel."""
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
        page = hass.data.get(KEY)
        on = page is not None and page.running() is not None
        return self.json(store.orders.told() if on else [], headers={"Cache-Control": "no-store"})


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the view once per HA run."""
    hass.http.register_view(OrdersView())
