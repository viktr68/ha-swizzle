"""A notification on the household's phones for each thing a guest asks for (SPEC §8d), with the two buttons Tonight
has. Off until phones are picked in Settings.

It goes through Apple's or Google's servers and stays on the phone, so it says what was asked for and never by whom.
Nothing of a phone, and nothing that was asked for, goes to the log either.
"""

from __future__ import annotations

import asyncio
from collections import Counter
from collections.abc import Callable
import logging
from typing import TYPE_CHECKING, Any

from homeassistant.auth.models import User
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STOP
from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.exceptions import UnknownUser
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.translation import async_get_translations
from homeassistant.util import slugify

from . import access, mean, settling, tags
from .const import DOMAIN, NAME, SIGNAL_ORDERS
from .messages import SwizzleError
from .naming import Names
from .orders import Order
from .recipes import version

if TYPE_CHECKING:
    from .storage import SwizzleData

_LOGGER = logging.getLogger(__name__)

SETTING = "order_phones"
APP = "mobile_app"
EVENT_TAPPED = "mobile_app_notification_action"  # Home Assistant's own, for a button in a notification
MADE, NOT_THIS = "SWIZZLE_MADE", "SWIZZLE_NOT"
# The first Android that asks for the phone to be unlocked before a button works (12).
LOCKS_FROM = 31
BUTTON = {"version_id": "order_made", "item_id": "order_served", "ingredient_id": "order_done"}


def _action(entry: ConfigEntry) -> str:
    """The action that notifies a phone: the app names it after the phone."""
    return f"{APP}_{slugify(entry.data.get('device_name') or '')}"


def _reachable(hass: HomeAssistant) -> dict[str, str]:
    """The phones that can be told something, by the action that does it. Of two with the same name Home Assistant
    reaches only one, and doesn't say which, so then neither is."""
    phones = hass.config_entries.async_entries(APP)
    named = Counter(_action(one) for one in phones)
    return {
        one.entry_id: action
        for one in phones
        if named[action := _action(one)] == 1 and hass.services.has_service("notify", action)
    }


async def _may(hass: HomeAssistant, store: SwizzleData, entry: ConfigEntry) -> bool:
    """Whether the phone's user may see what is asked for and act on it: a read-only user may not."""
    user = await hass.auth.async_get_user(entry.data.get("user_id") or "")
    return user is not None and user.is_active and not access.is_read_only(store.data["settings"], user)


async def async_for_panel(hass: HomeAssistant, store: SwizzleData) -> list[dict[str, Any]]:
    """The phones to pick from."""
    reachable = _reachable(hass)
    phones = [
        {"id": one.entry_id, "name": one.title, "reachable": one.entry_id in reachable}
        for one in hass.config_entries.async_entries(APP)
        if await _may(hass, store, one)
    ]
    return sorted(phones, key=lambda one: one["name"].casefold())


def _is_android(entry: ConfigEntry) -> bool:
    return entry.data.get("os_name") == "Android"


def _has_buttons(entry: ConfigEntry) -> bool:
    """Only where the phone has to be unlocked for them, since they change the log."""
    if not _is_android(entry):
        return True
    try:
        return int(entry.data.get("os_version") or 0) >= LOCKS_FROM
    except ValueError:
        return False


class OrderNotices:
    """One notification for each order, on each phone that was picked, for as long as it waits."""

    def __init__(self, hass: HomeAssistant, store: SwizzleData) -> None:
        self._hass = hass
        self._store = store
        # What waits, by id, with the sending of it, which says on which phones it is.
        self._sent: dict[str, asyncio.Task[list[str]] | None] = {}

    @callback
    def async_start(self) -> CALLBACK_TYPE:
        """Returns what stops it."""
        stops: list[Callable[[], None]] = [
            async_dispatcher_connect(self._hass, SIGNAL_ORDERS, self._look),
            self._hass.bus.async_listen(EVENT_TAPPED, self._tapped),
            # The queue isn't kept, so nothing that waits now waits when Home Assistant is back.
            self._hass.bus.async_listen(EVENT_HOMEASSISTANT_STOP, self._stopping),
        ]

        @callback
        def stop() -> None:
            for one in stops:
                one()
            self._clear_but(())

        return stop

    @callback
    def _stopping(self, _event: Event) -> None:
        self._clear_but(())

    @callback
    def _look(self) -> None:
        waiting = {one.id: one for one in self._store.orders.waiting()}
        self._clear_but(waiting)
        for order_id, order in waiting.items():
            if order_id not in self._sent:
                picked = self._store.settings[SETTING]
                self._sent[order_id] = self._hass.async_create_task(self._send(order, picked)) if picked else None

    @callback
    def _clear_but(self, waiting: Any) -> None:
        for order_id in [one for one in self._sent if one not in waiting]:
            if (sending := self._sent.pop(order_id)) is not None:
                self._hass.async_create_task(self._clear(order_id, sending))

    # --- What is sent ---

    async def _tell(self, phone_id: str, message: dict[str, Any]) -> bool:
        if (action := _reachable(self._hass).get(phone_id)) is None:
            return False
        try:
            await self._hass.services.async_call("notify", action, message, blocking=True)
        except Exception as err:  # noqa: BLE001  # whatever a phone does, the others are told
            _LOGGER.warning("A phone could not be told about an order (%s)", type(err).__name__)
            return False
        return True

    async def _send(self, order: Order, picked: list[str]) -> list[str]:
        data, names = self._store.data, Names(self._store.data, self._hass.config.language)
        if order.key == "version_id":
            title = names.drink(version(data, order.entry_id)["drink_id"])
        elif order.key == "item_id":
            title = names.item(data["items"][order.entry_id])
        else:
            title = names.ingredient(order.entry_id)
        several = len(mean.in_use(data)) > 1
        text = names.table["order_text_bar" if several else "order_text"].format(bar=data["bars"][order.bar_id]["name"])
        made, not_this = names.table[BUTTON[order.key]], names.table["order_decline"]
        path = tags.path(tags.BAR, order.bar_id)

        async def to(phone_id: str) -> bool:
            phone = self._hass.config_entries.async_get_entry(phone_id)
            if phone is None or phone.domain != APP or not await _may(self._hass, self._store, phone):
                return False
            # What a tap opens. Written like this the app on an iPhone opens it for a tap on the notification only,
            # and not for one on its buttons.
            opens = {"clickAction": path} if _is_android(phone) else {"url": {"_": path}}
            about: dict[str, Any] = {"tag": _tag(order.id), "priority": "high", "ttl": 0, **opens}
            if _has_buttons(phone):
                # What is tapped comes back with nothing but this name, so all that is needed is in it.
                about["actions"] = [
                    {"action": f"{MADE}_{order.id}_{phone_id}", "title": made, "authenticationRequired": True},
                    {"action": f"{NOT_THIS}_{order.id}_{phone_id}", "title": not_this, "authenticationRequired": True},
                ]
            return await self._tell(phone_id, {"title": title, "message": text, "data": about})

        told = await asyncio.gather(*(to(one) for one in picked))
        return [one for one, was_told in zip(picked, told, strict=True) if was_told]

    async def _clear(self, order_id: str, sending: asyncio.Task[list[str]]) -> None:
        """Not before it is there."""
        gone = {"message": "clear_notification", "data": {"tag": _tag(order_id)}}
        await asyncio.gather(*(self._tell(one, gone) for one in await sending))

    # --- A button ---

    @callback
    def _tapped(self, event: Event) -> None:
        action = event.data.get("action")
        for kind in (MADE, NOT_THIS):
            if isinstance(action, str) and action.startswith(f"{kind}_"):
                order_id, _, phone_id = action.removeprefix(f"{kind}_").partition("_")
                self._hass.async_create_task(self._settle(event, kind, order_id, phone_id))

    @access.marked_shared
    async def _settle(self, event: Event, kind: str, order_id: str, phone_id: str) -> None:
        """What the same button on Tonight does, by the user the phone belongs to."""
        try:
            user = await self._who(event)
            if kind == MADE:
                how = settling.as_on_tonight(self._store, order_id)
                settling.made(self._store, order_id, user.id, user.name, **how)
            else:
                settling.declined(self._store, order_id)
        except SwizzleError as err:
            texts = await async_get_translations(self._hass, self._hass.config.language, "exceptions", [DOMAIN])
            text = texts.get(f"component.{DOMAIN}.exceptions.{err.key}.message")
            # Not by the order's own tag: the app on Android takes that one away when a button was tapped.
            about = {"tag": "swizzle_answer", "url": "/swizzle", "clickAction": "/swizzle"}
            said = text.format(**err.placeholders) if text else str(err)
            await self._tell(phone_id, {"title": NAME, "message": said, "data": about})

    async def _who(self, event: Event) -> User:
        try:
            user = await access.async_user(self._hass, event.context)
        except UnknownUser:
            user = None
        if user is None or not user.is_active:
            raise SwizzleError("phone_unknown")
        access.check_shared(self._store.data["settings"], user)
        return user


def _tag(order_id: str) -> str:
    return f"swizzle_order_{order_id}"
