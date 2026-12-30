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

from . import access, bars, catalog, recipes, wants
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
    vol.Optional("glass"): vol.In([None, *catalog.GLASS_IDS, recipes.OTHER]),
    vol.Optional("glass_text"): NAME,
    vol.Optional("notes"): _text(2000),
}


def _amount(value: Any) -> float | int | None:
    """How much of something, exactly as entered (SPEC §4); none for "top up"."""
    if value is None:
        return None
    if not isinstance(value, int | float) or isinstance(value, bool) or not 0 < value <= 10000:
        raise vol.Invalid("expected an amount above 0")
    return value


GLASS = vol.In([*catalog.GLASS_IDS, recipes.OTHER])

LINE = {
    vol.Required("ingredient_id"): ID,
    vol.Optional("amount"): _amount,
    vol.Optional("unit"): vol.In(catalog.LISTS["units"]),
    vol.Optional("how"): vol.In([None, *catalog.LISTS["hows"]]),
    vol.Optional("optional"): bool,
    vol.Optional("item_id"): vol.Any(None, ID),
    vol.Optional("note"): NAME,
}
VERSION_FIELDS = {
    vol.Optional("name"): NAME,
    vol.Optional("source"): _text(200),
    vol.Optional("method"): vol.In(catalog.LISTS["methods"]),
    vol.Optional("glass"): GLASS,
    vol.Optional("glass_text"): NAME,
    vol.Optional("ice"): vol.In(catalog.LISTS["ice"]),
    vol.Optional("serves"): _whole(1, 100),
    vol.Optional("lines"): vol.All([LINE], vol.Length(max=40)),
    vol.Optional("garnish"): vol.All([LINE], vol.Length(max=20)),
    vol.Optional("notes"): _text(5000),
}
DRINK_FIELDS = {
    vol.Optional("name"): NAME,
    vol.Optional("aliases"): vol.All([vol.All(NAME, vol.NotIn([None]))], vol.Length(max=20)),
    vol.Optional("families"): vol.All([vol.In(catalog.LISTS["families"])], vol.Unique()),
    vol.Optional("occasions"): vol.All([vol.In(catalog.LISTS["occasions"])], vol.Unique()),
    vol.Optional("riff_of"): vol.Any(None, ID),
}


def _given(msg: Msg, fields: dict[Any, Any]) -> Msg:
    """The fields of a list like the ones above that were sent."""
    return _fields(msg, *(str(field) for field in fields))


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
@websocket_api.async_response
@access.reads
async def ws_data(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
    """Everything the panel shows that the user wrote, and what can be made from it, in one go."""
    if (store := _store(hass)) is None:
        send_error(connection, msg["id"], "not_loaded", "not_loaded")
        return
    # Read before the data, so nothing in the answer is older than the rest of it.
    users = {user.id: user.name for user in await hass.auth.async_get_users()}
    data = store.data
    makers = {one["created_by"] for name in ("versions", "wants") for one in data[name].values()}
    connection.send_result(
        msg["id"],
        {
            **{name: list(data[name].values()) for name in COLLECTIONS},
            # Worked out from the rest, so it is never older or newer than that.
            "matches": store.matches,
            "settings": store.settings,
            "access": access.for_panel(data["settings"], connection.user),
            # Who made which version and wants to make what (SPEC §4, §7c), and no other name.
            "people": {maker: users[maker] for maker in makers if users.get(maker)},
        },
    )


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/builtin"})
@callback
@access.reads
def ws_builtin(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
    """What ships with Swizzle. The panel asks once: it changes only with a release."""
    connection.send_result(
        msg["id"],
        {
            "kinds": catalog.KINDS,
            "ingredients": list(catalog.INGREDIENTS.values()),
            "drinks": list(catalog.DRINKS.values()),
            "versions": list(catalog.VERSIONS.values()),
            "lists": catalog.LISTS,
        },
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


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/ingredient/glass",
        vol.Required("ingredient_id"): ID,
        vol.Required("glass"): vol.In([None, *catalog.GLASS_IDS]),
    }
)
@callback
@access.shared
@_changes
def ws_ingredient_glass(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """What a style is served in, also a built-in one."""
    return bars.set_glass(store.data, msg["ingredient_id"], msg["glass"])


# --- Drinks and versions ----------------------------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/drink/add",
        **DRINK_FIELDS,
        vol.Required("version"): VERSION_FIELDS,
    }
)
@callback
@access.shared
@_changes
def ws_drink_add(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """A new drink and its first version."""
    values = _given(msg, DRINK_FIELDS)
    return recipes.add_drink(store.data, values, msg["version"], connection.user.id)


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/drink/save", vol.Required("drink_id"): ID, **DRINK_FIELDS}
)
@callback
@access.shared
@_changes
def ws_drink_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Change one of the user's own drinks."""
    return recipes.save_drink(store.data, msg["drink_id"], _given(msg, DRINK_FIELDS))


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/drink/delete", vol.Required("drink_id"): ID}
)
@callback
@access.shared
@_changes
def ws_drink_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Delete one of the user's own drinks, with its versions."""
    recipes.delete_drink(store.data, msg["drink_id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/drink/hide",
        vol.Required("drink_id"): ID,
        vol.Required("hidden"): bool,
    }
)
@callback
@access.shared
@_changes
def ws_drink_hide(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Hide a built-in drink, or show it again."""
    return recipes.hide_drink(store.data, msg["drink_id"], msg["hidden"])


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/drink/house", vol.Required("version_id"): ID}
)
@callback
@access.shared
@_changes
def ws_drink_house(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Make a version its drink's house version."""
    return recipes.set_house_version(store.data, msg["version_id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/version/add",
        vol.Required("drink_id"): ID,
        vol.Optional("based_on"): vol.Any(None, ID),
        **VERSION_FIELDS,
    }
)
@callback
@access.shared
@_changes
def ws_version_add(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Another way to make a drink."""
    values = _given(msg, VERSION_FIELDS) | _fields(msg, "based_on")
    return recipes.add_version(store.data, msg["drink_id"], values, connection.user.id)


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/version/save", vol.Required("version_id"): ID, **VERSION_FIELDS}
)
@callback
@access.shared
@_changes
def ws_version_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Change one of the user's own versions."""
    return recipes.save_version(store.data, msg["version_id"], _given(msg, VERSION_FIELDS))


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/version/delete", vol.Required("version_id"): ID}
)
@callback
@access.shared
@_changes
def ws_version_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Delete one of the user's own versions."""
    recipes.delete_version(store.data, msg["version_id"])


# --- Want to make -----------------------------------------------------------


WANT_NOTE = _text(500)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/want/add",
        vol.Optional("drink_id"): ID,
        vol.Optional("text"): NAME,
        vol.Optional("note"): WANT_NOTE,
    }
)
@callback
@access.shared
@_changes
def ws_want_add(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Put a drink, or a few words, on the Want to make list."""
    return wants.add(store.data, _fields(msg, "drink_id", "text", "note"), connection.user.id)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/want/save",
        vol.Required("want_id"): ID,
        vol.Optional("text"): NAME,
        vol.Optional("note"): WANT_NOTE,
    }
)
@callback
@access.shared
@_changes
def ws_want_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Change what is written on the list."""
    return wants.save(store.data, msg["want_id"], _fields(msg, "text", "note"))


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/want/tick", vol.Required("want_id"): ID, vol.Required("done"): bool}
)
@callback
@access.shared
@_changes
def ws_want_tick(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Made or tried, or not after all."""
    return wants.tick(store.data, msg["want_id"], msg["done"], dt_util.now().date())


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/want/delete", vol.Required("want_id"): ID}
)
@callback
@access.shared
@_changes
def ws_want_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Take something off the list."""
    wants.delete(store.data, msg["want_id"])


# --- Settings ----------------------------------------------------------------


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/settings/save", vol.Required("units"): vol.In(["ml", "cl", "oz"])}
)
@callback
@access.shared
@_changes
def ws_settings_save(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """The household's choices."""
    store.data["settings"]["units"] = msg["units"]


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
    ws_ingredient_glass,
    ws_drink_add,
    ws_drink_save,
    ws_drink_delete,
    ws_drink_hide,
    ws_drink_house,
    ws_version_add,
    ws_version_save,
    ws_version_delete,
    ws_want_add,
    ws_want_save,
    ws_want_tick,
    ws_want_delete,
    ws_settings_save,
)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register Swizzle's websocket commands once per HA run."""
    for command in COMMANDS:
        websocket_api.async_register_command(hass, command)
