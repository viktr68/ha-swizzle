"""Websocket commands for the panel (SPEC §3). Any HA user may call them; each one's
`access` mark says what a read-only user may do with it (SPEC §10)."""

from __future__ import annotations

from collections.abc import Callable
from datetime import date, datetime
from functools import wraps
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.util import dt as dt_util

from . import access, amounts, bars, catalog, photos, pour_logged, pours, recipes, records, scale, shopping, wants
from .const import COLLECTIONS, DOMAIN, SIGNAL_CHANGED, UNSENT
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


def _moment(value: Any) -> str | None:
    """A date and time with its time zone, kept in UTC, or none."""
    if value is None:
        return None
    try:
        moment = datetime.fromisoformat(value)
    except (TypeError, ValueError) as err:
        raise vol.Invalid("expected a date and time") from err
    if moment.tzinfo is None:
        raise vol.Invalid("expected a time zone")
    return pours.utc(moment)


def _above_zero(most: float) -> Callable[[Any], float]:
    """A number above 0. (To Python, true is one too.)"""

    def check(value: Any) -> float:
        if not isinstance(value, int | float) or isinstance(value, bool) or not 0 < value <= most:
            raise vol.Invalid(f"expected a number above 0, up to {most}")
        return value

    return check


ID = vol.All(str, vol.Length(min=1, max=64))
NAME = _text(80)
ABV = vol.Any(None, vol.All(vol.Coerce(float), vol.Range(0, 100)))

SIZE = _above_zero(50_000)  # ml: a keg is the biggest thing at a bar
GRAMS = _above_zero(100_000)
LEFT = vol.Any(0, SIZE)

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
    vol.Optional("size_ml"): vol.Any(None, SIZE),
    vol.Optional("remaining_ml"): vol.Any(None, LEFT),
    vol.Optional("empty_g"): vol.Any(None, GRAMS),
    vol.Optional("full_g"): vol.Any(None, GRAMS),
    vol.Optional("amount_at"): _moment,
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


def _stars(value: Any) -> float | None:
    """One to five stars with halves; half a star is the least."""
    if value is None:
        return None
    if not isinstance(value, int | float) or isinstance(value, bool) or value * 2 not in range(1, 11):
        raise vol.Invalid("expected stars from 0.5 to 5 in halves")
    return value


POUR_FIELDS = {
    vol.Optional("version_id"): ID,
    vol.Optional("made_on"): vol.All(_moment, vol.NotIn([None])),
    vol.Optional("servings"): _whole(1, 100),
    vol.Optional("serving"): vol.In(pours.SERVINGS),
    vol.Optional("for"): NAME,
    vol.Optional("notes"): _text(5000),
    vol.Optional("changes"): vol.Any(
        None,
        {
            vol.Required("lines"): vol.All([LINE], vol.Length(max=40)),
            vol.Optional("garnish"): vol.All([LINE], vol.Length(max=20)),
        },
    ),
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
            send_error(connection, msg["id"], err.key, err.key, **err.placeholders)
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
    makers = {one["created_by"] for name in ("versions", "wants", "pours") for one in data[name].values()}
    raters = {user_id for pour in data["pours"].values() for user_id in pour["ratings"]}
    viewer = connection.user
    connection.send_result(
        msg["id"],
        {
            **{name: list(data[name].values()) for name in COLLECTIONS if name not in UNSENT},
            # Everybody has their own, and sees no one else's.
            "favourites": data["favourites"].get(viewer.id, []),
            # Worked out from the rest, so it is never older or newer than that.
            "matches": store.matches,
            "weighing": store.weighing,
            "settings": store.settings,
            "access": access.for_panel(data["settings"], viewer),
            # Who made which version, wants to make what, and made or rated what is in the log
            # (SPEC §4, §7c), and no other name.
            "people": {one: users[one] for one in makers | raters if users.get(one)},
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
    {
        vol.Required("type"): f"{DOMAIN}/item/amount",
        vol.Required("item_id"): ID,
        vol.Optional("size_ml"): SIZE,
        vol.Exclusive("remaining_ml", "how"): LEFT,
        vol.Exclusive("grams", "how"): GRAMS,
        vol.Optional("weighed", default="now"): vol.In(["now", "new", "empty"]),
    }
)
@callback
@access.shared
@_changes
def ws_item_amount(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """How much is left in a bottle: in ml, or as it weighs now, when new, or empty."""
    if (grams := msg.get("grams")) is not None:
        return amounts.weigh(store.data, msg["item_id"], grams, msg["weighed"], msg.get("size_ml"))
    if "remaining_ml" not in msg:
        raise SwizzleError("amount_missing")
    return amounts.set_amount(store.data, msg["item_id"], msg["remaining_ml"], msg.get("size_ml"))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/scale/read"})
@callback
@access.reads
@_with_store
def ws_scale_read(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """What the scale picked in Settings shows now. Nothing reads it but this."""
    return {"grams": scale.read(store.hass, store.settings["scale"])}


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/item/delete", vol.Required("item_id"): ID}
)
@callback
@access.shared
@_changes
def ws_item_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Take an item away altogether."""
    bars.delete_item(store.data, msg["item_id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/shopping/add",
        vol.Optional("item_ids", default=list): vol.All([ID], vol.Length(max=100)),
        vol.Optional("ingredient_ids", default=list): vol.All([ID], vol.Length(max=100)),
    }
)
@websocket_api.async_response
@access.shared
async def ws_shopping_add(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
    """Put things on the to-do list picked in Settings (SPEC §8a). Swizzle keeps nothing of it."""
    if (store := _store(hass)) is None:
        send_error(connection, msg["id"], "not_loaded", "not_loaded")
        return
    try:
        done = await shopping.async_add_things(store, msg["item_ids"], msg["ingredient_ids"], connection.context(msg))
    except SwizzleError as err:
        send_error(connection, msg["id"], err.key, err.key, **err.placeholders)
        return
    connection.send_result(msg["id"], done)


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


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/ingredient/density",
        vol.Required("ingredient_id"): ID,
        vol.Required("density"): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(0.7, 1.6))),
    }
)
@callback
@access.shared
@_changes
def ws_ingredient_density(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Grams per ml, also of a built-in one. None: as Swizzle has it."""
    return bars.set_density(store.data, msg["ingredient_id"], msg["density"])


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
        vol.Optional("pour_id"): ID,  # keep what was made then
        **VERSION_FIELDS,
    }
)
@callback
@access.shared
@_changes
def ws_version_add(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Another way to make a drink."""
    values = _given(msg, VERSION_FIELDS) | _fields(msg, "based_on")
    if (pour_id := msg.get("pour_id")) is not None:
        return pours.keep_as_version(store.data, pour_id, msg["drink_id"], values, connection.user.id)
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


# --- The log, favourites and photos ------------------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/pour/log",
        vol.Required("bar_id"): ID,
        vol.Optional("item_id"): ID,
        vol.Optional("rating"): _stars,
        **POUR_FIELDS,
    }
)
@callback
@access.own
@_changes
def ws_pour_log(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """A drink was made, or something was served as it is. It is the caller's own."""
    values = _given(msg, POUR_FIELDS) | _fields(msg, "bar_id", "item_id", "rating")
    return pour_logged.async_log(store, values, connection.user.id, connection.user.name)


def _own_pour(store: SwizzleData, connection: Connection, msg: Msg) -> str:
    """The pour that is meant, when the caller may change it."""
    pour = records.get(store.data["pours"], msg["pour_id"])
    access.check_own(store.data["settings"], connection.user, pour)
    return pour["id"]


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/pour/save",
        vol.Required("pour_id"): ID,
        vol.Optional("bar_id"): ID,
        **POUR_FIELDS,
    }
)
@callback
@access.own
@_changes
def ws_pour_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Correct a pour, and what it took from the bar."""
    values = _given(msg, POUR_FIELDS) | _fields(msg, "bar_id")
    return pours.save(store.data, _own_pour(store, connection, msg), values, dt_util.now())


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/pour/rate",
        vol.Required("pour_id"): ID,
        vol.Required("rating"): _stars,
    }
)
@callback
@access.own
@_changes
def ws_pour_rate(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """The caller's own rating."""
    return pours.rate(store.data, _own_pour(store, connection, msg), connection.user.id, msg["rating"])


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/pour/delete", vol.Required("pour_id"): ID}
)
@callback
@access.own
@_changes
def ws_pour_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Take a pour out of the log, and put back what it took."""
    pours.delete(store.data, _own_pour(store, connection, msg))


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/drink/favourite",
        vol.Required("drink_id"): ID,
        vol.Required("on"): bool,
    }
)
@callback
@access.shared
@_changes
def ws_drink_favourite(store: SwizzleData, connection: Connection, msg: Msg) -> list[str]:
    """One of the caller's own favourites. Not for a read-only user (SPEC §10)."""
    return pours.favourite(store.data, msg["drink_id"], connection.user.id, msg["on"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/photos/set",
        vol.Required("of"): vol.In(["drink", "item", "pour"]),
        vol.Required("id_of"): ID,
        vol.Required("photo_ids"): vol.All([ID], vol.Length(max=100), vol.Unique()),
    }
)
@callback
@access.own
@_changes
def ws_photos_set(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Which photos a drink, an item or a pour has. A read-only user has only their own pours."""
    settings, user = store.data["settings"], connection.user
    if msg["of"] == "pour":
        access.check_own(settings, user, records.get(store.data["pours"], msg["id_of"]))
    elif access.is_read_only(settings, user):
        raise SwizzleError("read_only")
    photos.put(store.data, msg["of"], msg["id_of"], msg["photo_ids"], user.id)


# --- Settings ----------------------------------------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/settings/save",
        vol.Optional("units"): vol.In(["ml", "cl", "oz"]),
        vol.Optional("weights"): vol.In(["g", "oz"]),
        vol.Optional("scale"): vol.Any(None, vol.All(str, vol.Match(r"^sensor\.[a-z0-9_]{1,200}$"))),
        vol.Optional("shopping_list"): vol.Any(None, vol.All(str, vol.Match(r"^todo\.[a-z0-9_]{1,200}$"))),
        vol.Optional("shopping_low"): bool,
        vol.Optional("glass_ml"): {vol.In(list(pours.GLASS_ML)): _above_zero(2000)},
    }
)
@callback
@access.shared
@_changes
def ws_settings_save(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """The household's choices."""
    settings = store.data["settings"]
    settings.update(_fields(msg, "units", "weights", "scale", "shopping_list", "shopping_low"))
    if "glass_ml" in msg:
        settings["glass_ml"] = {**settings.get("glass_ml", {}), **msg["glass_ml"]}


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
    ws_item_amount,
    ws_scale_read,
    ws_item_delete,
    ws_shopping_add,
    ws_ingredient_save,
    ws_ingredient_delete,
    ws_locations_save,
    ws_ingredient_glass,
    ws_ingredient_density,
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
    ws_pour_log,
    ws_pour_save,
    ws_pour_rate,
    ws_pour_delete,
    ws_drink_favourite,
    ws_photos_set,
    ws_settings_save,
)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register Swizzle's websocket commands once per HA run."""
    for command in COMMANDS:
        websocket_api.async_register_command(hass, command)
