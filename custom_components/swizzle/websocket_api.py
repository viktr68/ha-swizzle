"""Websocket commands for the panel (SPEC §3). Any HA user may call them; each one's
`access` mark says what a read-only user may do with it (SPEC §10)."""

from __future__ import annotations

from collections.abc import Callable
from datetime import date
from functools import wraps
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.util import dt as dt_util

from . import access, bars, catalog
from .const import COLLECTIONS, DOMAIN, SIGNAL_CHANGED
from .messages import SwizzleError, send_error
from .storage import SwizzleData

type Connection = websocket_api.ActiveConnection
type Msg = dict[str, Any]


# --- What the fields may hold ----------------------------------------------


def _text(longest: int) -> Callable[[Any], str | None]:
    """Text without space around it; nothing left is no text."""

    def check(value: Any) -> str | None:
        if value is None:
            return None
        if not isinstance(value, str):
            raise vol.Invalid("expected text")
        if len(value := value.strip()) > longest:
            raise vol.Invalid(f"longer than {longest} characters")
        return value or None

    return check


def _day(value: Any) -> str | None:
    """A date as YYYY-MM-DD, or none."""
    if value is None:
        return None
    try:
        return date.fromisoformat(value).isoformat()
    except (TypeError, ValueError) as err:
        raise vol.Invalid("expected a date") from err


def _whole(low: int, high: int) -> Callable[[Any], int]:
    """A whole number. (To Python, true is one too.)"""

    def check(value: Any) -> int:
        if not isinstance(value, int) or isinstance(value, bool) or not low <= value <= high:
            raise vol.Invalid(f"expected a whole number from {low} to {high}")
        return value

    return check


ID = vol.All(str, vol.Length(min=1, max=64))
NAME = _text(80)
ABV = vol.Any(None, vol.All(vol.Coerce(float), vol.Range(0, 100)))

ITEM_FIELDS = {
    vol.Optional("bar_id"): vol.Any(None, ID),
    vol.Optional("ingredient_id"): ID,
    vol.Optional("label"): NAME,
    vol.Optional("producer"): NAME,
    vol.Optional("vintage"): vol.Any(None, _whole(1800, 2200)),
    vol.Optional("abv"): ABV,
    vol.Optional("status"): vol.In(bars.STATUSES),
    vol.Optional("spares"): _whole(0, 999),
    vol.Optional("count"): vol.Any(None, _whole(0, 9999)),
    vol.Optional("bought_on"): _day,
    vol.Optional("opened_on"): _day,
    vol.Optional("best_before"): _day,
    vol.Optional("location"): vol.Any(None, ID),
    vol.Optional("serve"): bool,
    vol.Optional("notes"): _text(2000),
}


def _fields(msg: Msg, *names: str) -> Msg:
    return {name: msg[name] for name in names if name in msg}


# --- How a command runs ----------------------------------------------------


def _store(hass: HomeAssistant) -> SwizzleData | None:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0].runtime_data.store if entries else None


def _with_store(func: Callable[[SwizzleData, Connection, Msg], Any]) -> Callable:
    """Give the command the store, and send back what it returns or why it was refused."""

    @wraps(func)
    def handler(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
        if (store := _store(hass)) is None:
            send_error(connection, msg["id"], "not_loaded", "not_loaded")
            return
        try:
            result = func(store, connection, msg)
        except SwizzleError as err:
            send_error(connection, msg["id"], err.key, err.key)
            return
        connection.send_result(msg["id"], result)

    return handler


def _changes(func: Callable[[SwizzleData, Connection, Msg], Any]) -> Callable:
    """`_with_store` for a command that changes something: also saves, and tells the panels."""

    @wraps(func)
    def change(store: SwizzleData, connection: Connection, msg: Msg) -> Any:
        result = func(store, connection, msg)
        store.async_changed()
        return result

    return _with_store(change)


# --- Reading ---------------------------------------------------------------


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/data"})
@callback
@access.reads
@_with_store
def ws_data(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Everything the panel shows that the user wrote, in one go."""
    data = store.data
    return {
        **{name: list(data[name].values()) for name in COLLECTIONS},
        "settings": data["settings"],
        "access": access.for_panel(data["settings"], connection.user),
    }


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/builtin"})
@callback
@access.reads
def ws_builtin(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
    """The built-in ingredients. The panel asks once: they change only with a release."""
    connection.send_result(
        msg["id"], {"kinds": catalog.KINDS, "ingredients": list(catalog.INGREDIENTS.values())}
    )


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
@access.reads
def ws_subscribe(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
    """An event after every change, so a panel open elsewhere follows along."""

    @callback
    def changed() -> None:
        connection.send_event(msg["id"], {})

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_CHANGED, changed)
    connection.send_result(msg["id"])


# --- Bars ------------------------------------------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/bar/save",
        vol.Optional("bar_id"): ID,
        vol.Optional("name"): vol.All(NAME, vol.NotIn([None])),
        vol.Optional("icon"): vol.All(str, vol.Match(r"^mdi:[a-z0-9-]{1,60}$")),
        vol.Optional("notes"): _text(2000),
    }
)
@callback
@access.shared
@_changes
def ws_bar_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Make a bar, or change one."""
    values = _fields(msg, "name", "icon", "notes")
    return bars.save_bar(store.data, values, msg.get("bar_id"), connection.user.id)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/bar/put_away",
        vol.Required("bar_id"): ID,
        vol.Required("away"): bool,
    }
)
@callback
@access.shared
@_changes
def ws_bar_put_away(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Put a bar away, or bring it back."""
    return bars.put_away(store.data, msg["bar_id"], msg["away"])


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/bar/delete", vol.Required("bar_id"): ID}
)
@callback
@access.shared
@_changes
def ws_bar_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Delete an empty bar."""
    bars.delete_bar(store.data, msg["bar_id"])


# --- Items -----------------------------------------------------------------


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/item/save", vol.Optional("item_id"): ID, **ITEM_FIELDS}
)
@callback
@access.shared
@_changes
def ws_item_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Put something in a bar, or change it."""
    values = _fields(msg, *bars.ITEM_DEFAULTS)
    if (item_id := msg.get("item_id")) is None:
        return bars.add_item(store.data, values, connection.user.id)
    return bars.save_item(store.data, values, item_id, connection.user.id)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/item/status",
        vol.Required("item_id"): ID,
        vol.Required("status"): vol.In(bars.STATUSES),
    }
)
@callback
@access.shared
@_changes
def ws_item_status(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Have, low or out."""
    return bars.set_status(store.data, msg["item_id"], msg["status"], dt_util.now().date())


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/item/open_spare", vol.Required("item_id"): ID}
)
@callback
@access.shared
@_changes
def ws_item_open_spare(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """The next bottle is opened."""
    return bars.open_spare(store.data, msg["item_id"], dt_util.now().date())


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/item/move",
        vol.Required("item_id"): ID,
        vol.Required("bar_id"): vol.Any(None, ID),
        vol.Optional("quantity"): _whole(1, 9999),
    }
)
@callback
@access.shared
@_changes
def ws_item_move(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Move an item, or some of it, to another bar or share it."""
    return bars.move_item(
        store.data, msg["item_id"], msg["bar_id"], msg.get("quantity"), connection.user.id
    )


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/item/delete", vol.Required("item_id"): ID}
)
@callback
@access.shared
@_changes
def ws_item_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Take an item away altogether."""
    bars.delete_item(store.data, msg["item_id"])


# --- The user's own ingredients, and places --------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/ingredient/save",
        vol.Optional("ingredient_id"): ID,
        vol.Optional("name"): vol.All(NAME, vol.NotIn([None])),
        vol.Optional("parent_id"): vol.Any(None, ID),
        vol.Optional("kind"): vol.In(catalog.KINDS),
        vol.Optional("abv"): ABV,
    }
)
@callback
@access.shared
@_changes
def ws_ingredient_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Make one of the user's own ingredients, or change it."""
    values = _fields(msg, "name", "parent_id", "kind", "abv")
    return bars.save_ingredient(store.data, values, msg.get("ingredient_id"), connection.user.id)


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/ingredient/delete", vol.Required("ingredient_id"): ID}
)
@callback
@access.shared
@_changes
def ws_ingredient_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Delete one of the user's own ingredients that nothing uses."""
    bars.delete_ingredient(store.data, msg["ingredient_id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/locations/save",
        vol.Required("locations"): vol.All(
            [{vol.Optional("id"): ID, vol.Required("name"): NAME}], vol.Length(max=50)
        ),
    }
)
@callback
@access.shared
@_changes
def ws_locations_save(store: SwizzleData, connection: Connection, msg: Msg) -> list[Msg]:
    """The places in a bar, in the user's order."""
    return bars.save_locations(store.data, msg["locations"])


COMMANDS = (
    ws_data,
    ws_builtin,
    ws_subscribe,
    ws_bar_save,
    ws_bar_put_away,
    ws_bar_delete,
    ws_item_save,
    ws_item_status,
    ws_item_open_spare,
    ws_item_move,
    ws_item_delete,
    ws_ingredient_save,
    ws_ingredient_delete,
    ws_locations_save,
)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register Swizzle's websocket commands once per HA run."""
    for command in COMMANDS:
        websocket_api.async_register_command(hass, command)
