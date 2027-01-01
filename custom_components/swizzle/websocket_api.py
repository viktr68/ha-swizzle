"""Websocket commands for the panel (SPEC §3). Any HA user may call them; each one's
`access` mark says what a read-only user may do with it (SPEC §10)."""

from __future__ import annotations

from collections.abc import Callable
from functools import wraps
from typing import Any
from uuid import uuid4

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.util import dt as dt_util

from . import (
    access,
    amounts,
    bars,
    batches,
    blinds,
    bottling,
    bought,
    catalog,
    collected,
    evenings,
    fresh,
    happenings,
    homemade,
    incoming,
    menus,
    phones,
    photos,
    planning,
    plans,
    pour_logged,
    pours,
    recipes,
    records,
    scale,
    settling,
    shopping,
    stats,
    tags,
    thermometers,
    wants,
    websocket_guest,
)
from .const import COLLECTIONS, DOMAIN, SIGNAL_CHANGED, SIGNAL_ORDERS, SIGNAL_TEMPERATURES, UNSENT
from .fields import (
    ABV,
    BATCH_FIELDS,
    BLIND_FIELDS,
    COLLECTION_FIELDS,
    DRINK_FIELDS,
    EVENING_FIELDS,
    GRAMS,
    HOMEMADE,
    ID,
    ITEM_FIELDS,
    KEEPS,
    LEFT,
    MENU_FIELDS,
    NAME,
    PART_WATER,
    PLAN_FIELDS,
    POUR_FIELDS,
    SCORES,
    SERVE_C,
    SIZE,
    SWAPS,
    THERMOMETER,
    VERSION_FIELDS,
    above_zero,
    stars,
    text,
    whole,
)
from .messages import SwizzleError, send_error
from .storage import SwizzleData

JUST_MADE = 20  # of what was made at home, how many can still be undone

type Connection = websocket_api.ActiveConnection
type Msg = dict[str, Any]


def _given(msg: Msg, fields: dict[Any, Any]) -> Msg:
    """The fields of one of the lists in fields.py that were sent."""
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
    makers = {one["created_by"] for name in ("versions", "wants", "pours", "evenings", "blind_tests") for one in data[name].values()}
    raters = {user_id for pour in data["pours"].values() for user_id in pour["ratings"]}
    viewer = connection.user
    tests = [blinds.for_user(one, viewer.id) for one in data["blind_tests"].values()]
    raters |= {user_id for test in tests for user_id in test["scores"] or ()}
    connection.send_result(
        msg["id"],
        {
            **{name: list(data[name].values()) for name in COLLECTIONS if name not in UNSENT},
            # Not what the numbers are, until that is for the viewer to know (SPEC §7c).
            "blind_tests": tests,
            # Everybody has their own, and sees no one else's.
            "favourites": data["favourites"].get(viewer.id, []),
            "tag_links": data["tag_links"],
            # What came of what was ticked off on the shopping list (SPEC §8a).
            "bought": bought.for_panel(data),
            # Worked out from the rest, so it is never older or newer than that.
            "matches": store.matches,
            "weighing": store.weighing,
            "fresh": store.fresh,
            # Who may only look is for the admins to see, and the guest page tells of itself.
            "settings": {
                key: value for key, value in store.settings.items() if key not in (access.SETTING, access.GUEST_REMOTE)
            },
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

    @callback
    def ordered() -> None:
        """What guests asked for is fetched on its own, by who may see it (orders.py)."""
        if (store := _store(hass)) and not access.is_read_only(store.data["settings"], connection.user):
            connection.send_event(msg["id"], {"orders": True})

    stops = [async_dispatcher_connect(hass, SIGNAL_CHANGED, changed), async_dispatcher_connect(hass, SIGNAL_ORDERS, ordered)]

    @callback
    def stop() -> None:
        for one in stops:
            one()

    connection.subscriptions[msg["id"]] = stop
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/temperatures"})
@callback
@access.reads
def ws_temperatures(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
    """How cold it is at each place with a sensor, in °C, now and whenever that is another (SPEC §6c). Apart
    from the data, which a fridge that hums along is no reason to send again."""

    @callback
    def tell() -> None:
        store = _store(hass)
        connection.send_event(msg["id"], {"places": store.temperatures if store else {}})

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_TEMPERATURES, tell)
    connection.send_result(msg["id"])
    tell()


# --- Stats (SPEC §7c) --------------------------------------------------------


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/stats", vol.Required("period"): vol.In(stats.PERIODS)}
)
@callback
@access.reads
@_with_store
def ws_stats(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """What the log says of the drinks in a period, and the viewer's own taste."""
    return stats.stats(store.data, msg["period"], connection.user.id, dt_util.now())


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/year", vol.Required("year"): whole(1, 9999)})
@callback
@access.reads
@_with_store
def ws_year(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """A look back at a year."""
    return stats.year(store.data, msg["year"], connection.user.id, dt_util.now())


# --- Home Assistant's tags (SPEC §7c) ------------------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/tag/link",
        vol.Required("tag_id"): vol.All(str, vol.Length(min=1, max=255)),
        vol.Required("kind"): vol.In(tags.KINDS),
        vol.Required("target_id"): ID,
        vol.Optional("notify", default=True): bool,
    }
)
@callback
@access.shared
@_changes
def ws_tag_link(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Say what one of Home Assistant's tags is on."""
    return tags.link(store.data, msg["tag_id"], msg["kind"], msg["target_id"], msg["notify"])


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/tag/unlink", vol.Required("tag_id"): vol.All(str, vol.Length(min=1, max=255))}
)
@callback
@access.shared
@_changes
def ws_tag_unlink(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """It is on nothing any more."""
    tags.unlink(store.data, msg["tag_id"])


# --- Bars ------------------------------------------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/bar/save",
        vol.Optional("bar_id"): ID,
        vol.Optional("name"): vol.All(NAME, vol.NotIn([None])),
        vol.Optional("icon"): vol.All(str, vol.Match(r"^mdi:[a-z0-9-]{1,60}$")),
        vol.Optional("notes"): text(2000),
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
        return bars.add_item(store.data, values, connection.user.id, dt_util.now().date())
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
    {vol.Required("type"): f"{DOMAIN}/item/bought", vol.Required("item_id"): ID}
)
@callback
@access.shared
@_changes
def ws_item_bought(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """One tap in Shopping, as when it is ticked off on the list (SPEC §8a)."""
    return bars.buy(store.data, msg["item_id"], dt_util.now().date())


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
    {vol.Required("type"): f"{DOMAIN}/item/begin", vol.Required("item_id"): ID}
)
@callback
@access.shared
@_changes
def ws_item_begin(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Opened today, or bought today, whichever its days are counted from (SPEC §6b)."""
    return fresh.begin(store.data, msg["item_id"], dt_util.now().date())


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/item/move",
        vol.Required("item_id"): ID,
        vol.Required("bar_id"): vol.Any(None, ID),
        vol.Optional("quantity"): whole(1, 9999),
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
        vol.Optional("amounts", default=dict): {ID: vol.All(text(60), vol.NotIn([None]))},
    }
)
@websocket_api.async_response
@access.shared
async def ws_shopping_add(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
    """Put things on the to-do list picked in Settings (SPEC §8a), and follow what becomes of them there."""
    if (store := _store(hass)) is None:
        send_error(connection, msg["id"], "not_loaded", "not_loaded")
        return
    try:
        done = await shopping.async_add_things(store, msg["item_ids"], msg["ingredient_ids"], connection.context(msg), amounts=msg["amounts"])
    except SwizzleError as err:
        send_error(connection, msg["id"], err.key, err.key, **err.placeholders)
        return
    connection.send_result(msg["id"], done)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/shopping/undo", vol.Required("entry_id"): ID})
@callback
@access.shared
@_changes
def ws_shopping_undo(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """What was ticked off on the list wasn't bought after all."""
    bought.undo(store.data, msg["entry_id"])


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/shopping/dismiss", vol.Required("entry_id"): ID})
@callback
@access.shared
@_changes
def ws_shopping_dismiss(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Don't ask any more about something that was ticked off."""
    bought.dismiss(store.data, msg["entry_id"])


# --- The user's own ingredients, and places --------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/ingredient/save",
        vol.Optional("ingredient_id"): ID,
        vol.Optional("name"): vol.All(NAME, vol.NotIn([None])),
        vol.Optional("parent_id"): vol.Any(None, ID),
        vol.Optional("kind"): vol.In(catalog.KINDS),
        vol.Optional("abv"): ABV,
        vol.Optional("flavoured"): bool,
    }
)
@callback
@access.shared
@_changes
def ws_ingredient_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Make one of the user's own ingredients, or change it."""
    values = _fields(msg, "name", "parent_id", "kind", "abv", "flavoured")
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
            [{vol.Optional("id"): ID, vol.Required("name"): NAME, vol.Optional("sensor"): vol.Any(None, THERMOMETER)}], vol.Length(max=50)
        ),
    }
)
@callback
@access.shared
@_changes
def ws_locations_save(store: SwizzleData, connection: Connection, msg: Msg) -> list[Msg]:
    """The places in a bar, in the user's order, each with the sensor that says how cold it is there."""
    had = {one["id"]: one["sensor"] for one in store.data["settings"]["locations"]}
    for one in msg["locations"]:
        # One that was picked before may be away just now, and stays.
        if (sensor := one.get("sensor")) and sensor != had.get(one.get("id")):
            thermometers.check(store.hass, sensor)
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


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/ingredient/fresh",
        vol.Required("ingredient_id"): ID,
        vol.Required("days"): vol.Any(None, KEEPS),
    }
)
@callback
@access.shared
@_changes
def ws_ingredient_fresh(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """How many days it keeps, also a built-in one. 0: it just keeps. None: as Swizzle has it."""
    return fresh.set_days(store.data, msg["ingredient_id"], msg["days"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/ingredient/serving",
        vol.Required("ingredient_id"): ID,
        vol.Required("serve_c"): vol.Any(None, SERVE_C),
    }
)
@callback
@access.shared
@_changes
def ws_ingredient_serving(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """How cold it is best served, also a built-in one: from and to, in °C. None: as Swizzle has it."""
    return bars.set_serving(store.data, msg["ingredient_id"], msg["serve_c"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/ingredient/swaps",
        vol.Required("ingredient_id"): ID,
        vol.Required("substitutes"): SWAPS,
    }
)
@callback
@access.shared
@_changes
def ws_ingredient_swaps(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """What may stand in for it, also for a built-in one, the first choice first (SPEC §5)."""
    return bars.set_swaps(store.data, msg["ingredient_id"], msg["substitutes"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/homemade/save",
        vol.Required("ingredient_id"): ID,
        vol.Required("recipe"): vol.Any(None, HOMEMADE),
    }
)
@callback
@access.shared
@_changes
def ws_homemade_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """How the household makes it, also a built-in one (SPEC §6d). None: as Swizzle has it."""
    return homemade.save(store.data, msg["ingredient_id"], msg["recipe"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/homemade/make",
        vol.Required("ingredient_id"): ID,
        vol.Required("bar_id"): vol.Any(None, ID),
        vol.Required("ml"): SIZE,
        vol.Optional("times", default=1): above_zero(100),
        vol.Optional("item_id"): vol.Any(None, ID),
    }
)
@callback
@access.shared
@_changes
def ws_homemade_make(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Made today: into a bottle that is there, or a new one."""
    said = (msg[key] for key in ("ingredient_id", "bar_id", "ml", "times"))
    item, done = homemade.make(store.data, *said, msg.get("item_id"), connection.user.id, dt_util.now())
    token = uuid4().hex
    store.made[token] = done
    for old in list(store.made)[:-JUST_MADE]:
        del store.made[old]
    return {"item": item, "undo": token}


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/homemade/undo", vol.Required("undo"): ID})
@callback
@access.shared
@_changes
def ws_homemade_undo(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """It wasn't made after all. Only for a while: what to put back isn't kept."""
    if (done := store.made.pop(msg["undo"], None)) is None:
        raise SwizzleError("not_found")
    homemade.undo(store.data, done)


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
    {
        vol.Required("type"): f"{DOMAIN}/drink/occasions",
        vol.Required("drink_id"): ID,
        vol.Required("occasions"): DRINK_FIELDS["occasions"],
    }
)
@callback
@access.shared
@_changes
def ws_drink_occasions(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Say when a built-in drink is served."""
    return recipes.set_occasions(store.data, msg["drink_id"], msg["occasions"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/drink/origins",
        vol.Required("drink_id"): ID,
        vol.Required("origins"): DRINK_FIELDS["origins"],
    }
)
@callback
@access.shared
@_changes
def ws_drink_origins(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Say where a built-in drink is from."""
    return recipes.set_origins(store.data, msg["drink_id"], msg["origins"])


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


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/drink/off_menu", vol.Required("drink_id"): ID, vol.Required("off"): bool}
)
@callback
@access.shared
@_changes
def ws_drink_off_menu(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Keep a drink off everything guests look at, or not any more (SPEC §7b)."""
    return menus.set_off_menu(store.data, msg["drink_id"], msg["off"])


# --- Menus and evenings -------------------------------------------------------


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/menu/save", vol.Optional("menu_id"): ID, **MENU_FIELDS})
@callback
@access.shared
@_changes
def ws_menu_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Make a menu, or change one."""
    return menus.save(store.data, _given(msg, MENU_FIELDS), msg.get("menu_id"), connection.user.id)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/menu/delete", vol.Required("menu_id"): ID})
@callback
@access.shared
@_changes
def ws_menu_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Delete a menu."""
    menus.delete(store.data, msg["menu_id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/menu/plan",
        vol.Required("bar_id"): ID,
        vol.Required("drinks"): vol.All(
            [{vol.Required("version_id"): ID, vol.Required("servings"): whole(1, 1000)}], vol.Length(max=menus.MOST)
        ),
    }
)
@callback
@access.reads
@_with_store
def ws_menu_plan(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """What so many of some drinks take, whether the bar has it, and what to buy. Nothing is kept."""
    records.get(store.data["bars"], msg["bar_id"])
    wanted = [(recipes.version(store.data, one["version_id"])["id"], one["servings"]) for one in msg["drinks"]]
    return planning.plan(store.data, wanted, msg["bar_id"], dt_util.now().date())


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/plan/save", vol.Optional("plan_id"): ID, **PLAN_FIELDS})
@callback
@access.shared
@_changes
def ws_plan_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Prepare an evening, or change one that is prepared (SPEC §7e)."""
    return plans.save(store.data, _given(msg, PLAN_FIELDS), msg.get("plan_id"), connection.user.id)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/plan/needs", vol.Required("plan_id"): ID})
@callback
@access.reads
@_with_store
def ws_plan_needs(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """What a prepared evening takes, as its bar is now, and what to buy for it. Nothing is kept."""
    plan = records.get(store.data["plans"], msg["plan_id"])
    records.get(store.data["bars"], plan["bar_id"])
    drinks, served = plans.wanted(plan)
    today = dt_util.now().date()
    then = dt_util.as_local(dt_util.parse_datetime(plan["starts_at"], raise_on_error=True)).date()
    return planning.plan(store.data, drinks, plan["bar_id"], max(today, then), served)


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/plan/start", vol.Required("plan_id"): ID, vol.Optional("menu_name"): NAME}
)
@callback
@access.shared
@_changes
def ws_plan_start(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """A prepared evening begins now: an ordinary one, with its menu."""
    evening = plans.start(store.data, msg["plan_id"], msg.get("menu_name"), connection.user.id, dt_util.utcnow())
    happenings.evening_started(store, evening)
    return evening


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/plan/delete", vol.Required("plan_id"): ID})
@callback
@access.shared
@_changes
def ws_plan_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Delete a prepared evening."""
    plans.delete(store.data, msg["plan_id"])


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/evening/save", vol.Optional("evening_id"): ID, **EVENING_FIELDS}
)
@callback
@access.shared
@_changes
def ws_evening_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Start an evening, put one in afterwards, or correct one (SPEC §7c)."""
    values = _given(msg, EVENING_FIELDS)
    now, evening_id = dt_util.utcnow(), msg.get("evening_id")
    evening = evenings.save(store.data, values, evening_id, connection.user.id, now)
    # One that is given a time began before, or is over: it is put in, not started.
    if evening_id is None and "started_at" not in values and evenings.is_on(evening, now):
        happenings.evening_started(store, evening)
    return evening


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/evening/end", vol.Required("evening_id"): ID})
@callback
@access.shared
@_changes
def ws_evening_end(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """The evening is over."""
    return happenings.end_evening(store, msg["evening_id"])


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/evening/delete", vol.Required("evening_id"): ID})
@callback
@access.shared
@_changes
def ws_evening_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Delete an evening. Its pours stay."""
    evening = store.data["evenings"].get(msg["evening_id"])
    evenings.delete(store.data, msg["evening_id"])
    if evenings.is_on(evening, dt_util.utcnow()):
        happenings.evening_ended(store, evening)


# --- Collections --------------------------------------------------------------


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/collection/save", vol.Optional("collection_id"): ID, **COLLECTION_FIELDS}
)
@callback
@access.shared
@_changes
def ws_collection_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Make a collection, or change one."""
    return collected.save(store.data, _given(msg, COLLECTION_FIELDS), msg.get("collection_id"), connection.user.id)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/collection/drink",
        vol.Required("collection_id"): ID,
        vol.Required("drink_id"): ID,
        vol.Required("inside"): bool,
    }
)
@callback
@access.shared
@_changes
def ws_collection_drink(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Put a drink in a collection, or take it out."""
    return collected.put(store.data, msg["collection_id"], msg["drink_id"], msg["inside"])


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/collection/delete", vol.Required("collection_id"): ID}
)
@callback
@access.shared
@_changes
def ws_collection_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Delete a collection. Its drinks stay."""
    collected.delete(store.data, msg["collection_id"])


# --- Want to make -----------------------------------------------------------


WANT_NOTE = text(500)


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


# --- What guests ask for (SPEC §7b) ------------------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/order/made",
        vol.Required("order_id"): ID,
        vol.Optional("serving"): vol.In(pours.SERVINGS),
        vol.Optional("batch_id"): ID,
    }
)
@callback
@access.shared
@_with_store
def ws_order_made(store: SwizzleData, connection: Connection, msg: Msg) -> Msg | None:
    """It was made, or handed over (settling.py)."""
    who = connection.user
    return settling.made(store, msg["order_id"], who.id, who.name, **_fields(msg, "serving", "batch_id"))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/order/decline", vol.Required("order_id"): ID})
@callback
@access.shared
@_with_store
def ws_order_decline(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Not this one. Nothing is logged."""
    settling.declined(store, msg["order_id"])


# --- Blind taste tests (SPEC §7c) ----------------------------------------------


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/blind/start", **BLIND_FIELDS})
@callback
@access.shared
@_changes
def ws_blind_start(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    test = blinds.start(store.data, _given(msg, BLIND_FIELDS), connection.user.id)
    return blinds.for_user(test, connection.user.id)


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/blind/score", vol.Required("test_id"): ID, vol.Required("scores"): SCORES}
)
@callback
@access.own
@_changes
def ws_blind_score(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """The caller's own score, which a read-only user has too."""
    blinds.score(store.data, msg["test_id"], connection.user.id, msg["scores"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/blind/write_down",
        vol.Required("test_id"): ID,
        vol.Optional("guest_id"): ID,
        vol.Optional("name", default=None): NAME,
        vol.Required("scores"): SCORES,
    }
)
@callback
@access.shared
@_changes
def ws_blind_write_down(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """The score of a guest without an account, new or corrected."""
    blinds.write_down(store.data, msg["test_id"], connection.user.id, msg.get("guest_id"), msg["name"], msg["scores"])


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/blind/strike_out", vol.Required("test_id"): ID, vol.Required("guest_id"): ID}
)
@callback
@access.shared
@_changes
def ws_blind_strike_out(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Take away a score that was written down."""
    blinds.strike_out(store.data, msg["test_id"], connection.user.id, msg["guest_id"])


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/blind/reveal", vol.Required("test_id"): ID})
@callback
@access.shared
@_changes
def ws_blind_reveal(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    test = blinds.reveal(store.data, msg["test_id"], connection.user.id, dt_util.utcnow())
    return blinds.for_user(test, connection.user.id)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/blind/delete", vol.Required("test_id"): ID})
@callback
@access.shared
@_changes
def ws_blind_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    blinds.delete(store.data, msg["test_id"], connection.user.id, connection.user.is_admin)


# --- Batches (SPEC §7d) -------------------------------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/batch/make",
        vol.Required("version_id"): ID,
        vol.Required("bar_id"): ID,
        vol.Required("drinks"): whole(1, bottling.MOST),
        vol.Required("served"): vol.In(bottling.SERVED),
        vol.Required("water"): PART_WATER,
        vol.Optional("by_hand", default=list): vol.All([whole(0, 199)], vol.Unique()),
        vol.Optional("size_ml"): vol.Any(None, SIZE),
        vol.Optional("location"): vol.Any(None, ID),
    }
)
@callback
@access.shared
@_changes
def ws_batch_make(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """A bottle was mixed: what went in is taken from the bar, and it is not a pour."""
    more = _fields(msg, "size_ml", "location")
    said = (msg[key] for key in ("version_id", "bar_id", "drinks", "served", "water", "by_hand"))
    return batches.make(store.data, *said, connection.user.id, dt_util.now(), **more)


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/batch/save", vol.Required("batch_id"): ID, **BATCH_FIELDS}
)
@callback
@access.shared
@_changes
def ws_batch_save(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """Correct how many are left, or where it stands."""
    return batches.save(store.data, msg["batch_id"], _given(msg, BATCH_FIELDS))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/batch/undo", vol.Required("batch_id"): ID})
@callback
@access.shared
@_changes
def ws_batch_undo(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """It wasn't made after all: put back what it took."""
    batches.undo(store.data, msg["batch_id"])


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/batch/delete", vol.Required("batch_id"): ID})
@callback
@access.shared
@_changes
def ws_batch_delete(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Throw it away. Nothing comes back."""
    batches.delete(store.data, msg["batch_id"])


# --- The log, favourites and photos ------------------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/pour/log",
        vol.Required("bar_id"): ID,
        vol.Optional("item_id"): ID,
        vol.Optional("batch_id"): ID,
        vol.Optional("rating"): stars,
        **POUR_FIELDS,
    }
)
@callback
@access.own
@_changes
def ws_pour_log(store: SwizzleData, connection: Connection, msg: Msg) -> Msg:
    """A drink was made, also from a batch, or something was served as it is. It is the caller's own."""
    values = _given(msg, POUR_FIELDS) | _fields(msg, "bar_id", "item_id", "batch_id", "rating")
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
        vol.Required("rating"): stars,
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
        vol.Required("type"): f"{DOMAIN}/version/favourite",
        vol.Required("version_id"): ID,
        vol.Required("on"): bool,
    }
)
@callback
@access.shared
@_changes
def ws_version_favourite(store: SwizzleData, connection: Connection, msg: Msg) -> list[str]:
    """One of the caller's own favourites. Not for a read-only user (SPEC §10)."""
    return pours.favourite(store.data, msg["version_id"], connection.user.id, msg["on"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/photos/set",
        vol.Required("of"): vol.In(["drink", "version", "item", "pour", "evening", "ingredient"]),
        vol.Required("id_of"): ID,
        vol.Required("photo_ids"): vol.All([ID], vol.Length(max=100), vol.Unique()),
    }
)
@callback
@access.own
@_changes
def ws_photos_set(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """Which photos a drink, a version, an item, a pour, an evening or one of the user's own ingredients has.
    A read-only user has only their own pours."""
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
        vol.Optional("order_phones"): vol.All([ID], vol.Length(max=100), vol.Unique()),
        vol.Optional(access.GUEST_REMOTE): bool,
        vol.Optional("glass_ml"): {vol.In(list(pours.GLASS_ML)): above_zero(2000)},
    }
)
@callback
@access.shared
@_changes
def ws_settings_save(store: SwizzleData, connection: Connection, msg: Msg) -> None:
    """The household's choices. Whether guests may come in from outside is an admin's."""
    settings = store.data["settings"]
    if access.GUEST_REMOTE in msg:
        access.check_admin(connection.user)
    settings.update(_fields(msg, access.GUEST_REMOTE, "units", "weights", "scale", "shopping_list", "shopping_low", "order_phones"))
    if "glass_ml" in msg:
        settings["glass_ml"] = {**settings.get("glass_ml", {}), **msg["glass_ml"]}


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/phones"})
@websocket_api.async_response
@access.shared
async def ws_phones(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
    """The phones that can be told what guests ask for (SPEC §8d)."""
    if (store := _store(hass)) is None:
        send_error(connection, msg["id"], "not_loaded", "not_loaded")
        return
    connection.send_result(msg["id"], await phones.async_for_panel(hass, store))


# --- Who may only look ----------------------------------------------------------


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/access/users"})
@websocket_api.async_response
@access.admin
async def ws_access_users(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
    """The home's users, for an admin who picks the ones that may only look (SPEC §10)."""
    people = await access.async_people(hass)
    if (store := _store(hass)) is None:
        send_error(connection, msg["id"], "not_loaded", "not_loaded")
        return
    chosen = store.data["settings"].get(access.SETTING) or []
    connection.send_result(msg["id"], {"people": people, "read_only_users": chosen})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/access/save", vol.Required("read_only_users"): vol.All([ID], vol.Length(max=500))}
)
@websocket_api.async_response
@access.admin
async def ws_access_save(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
    """Who may only look. Admins never, and nobody who isn't a user here."""
    people = await access.async_people(hass)
    if (store := _store(hass)) is None:
        send_error(connection, msg["id"], "not_loaded", "not_loaded")
        return
    can_be = {one["id"] for one in people if not one["admin"]}
    chosen = [one for one in dict.fromkeys(msg["read_only_users"]) if one in can_be]
    store.data["settings"][access.SETTING] = chosen
    store.async_changed()
    connection.send_result(msg["id"], chosen)


# --- Importing a file ----------------------------------------------------------


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/import/apply",
        vol.Required("token"): ID,
        vol.Optional("theirs", default=False): bool,
        vol.Optional("people", default=dict): {ID: ID},
    }
)
@websocket_api.async_response
@access.shared
async def ws_import_apply(hass: HomeAssistant, connection: Connection, msg: Msg) -> None:
    """Write what was looked at (SPEC §11a). A backup is for admins only, which incoming.py checks."""
    if (store := _store(hass)) is None:
        send_error(connection, msg["id"], "not_loaded", "not_loaded")
        return
    try:
        done = await incoming.async_apply(store, connection.user, msg["token"], msg["theirs"], msg["people"])
    except SwizzleError as err:
        send_error(connection, msg["id"], err.key, err.key, **err.placeholders)
        return
    connection.send_result(msg["id"], done)


COMMANDS = (
    ws_data,
    ws_builtin,
    ws_subscribe,
    ws_temperatures,
    ws_stats,
    ws_year,
    ws_tag_link,
    ws_tag_unlink,
    ws_bar_save,
    ws_bar_put_away,
    ws_bar_delete,
    ws_item_save,
    ws_item_status,
    ws_item_bought,
    ws_item_open_spare,
    ws_item_begin,
    ws_item_move,
    ws_item_amount,
    ws_scale_read,
    ws_item_delete,
    ws_shopping_add,
    ws_shopping_undo,
    ws_shopping_dismiss,
    ws_ingredient_save,
    ws_homemade_save,
    ws_homemade_make,
    ws_homemade_undo,
    ws_ingredient_delete,
    ws_locations_save,
    ws_ingredient_glass,
    ws_ingredient_density,
    ws_ingredient_fresh,
    ws_ingredient_serving,
    ws_ingredient_swaps,
    ws_drink_add,
    ws_drink_save,
    ws_drink_delete,
    ws_drink_hide,
    ws_drink_occasions,
    ws_drink_origins,
    ws_drink_house,
    ws_version_add,
    ws_version_save,
    ws_version_delete,
    ws_drink_off_menu,
    ws_menu_save,
    ws_menu_delete,
    ws_menu_plan,
    ws_plan_save,
    ws_plan_needs,
    ws_plan_start,
    ws_plan_delete,
    ws_evening_save,
    ws_evening_end,
    ws_evening_delete,
    ws_collection_save,
    ws_collection_drink,
    ws_collection_delete,
    ws_want_add,
    ws_want_save,
    ws_want_tick,
    ws_want_delete,
    ws_order_made,
    ws_order_decline,
    ws_blind_start,
    ws_blind_score,
    ws_blind_write_down,
    ws_blind_strike_out,
    ws_blind_reveal,
    ws_blind_delete,
    ws_batch_make,
    ws_batch_save,
    ws_batch_undo,
    ws_batch_delete,
    ws_pour_log,
    ws_pour_save,
    ws_pour_rate,
    ws_pour_delete,
    ws_version_favourite,
    ws_photos_set,
    ws_settings_save,
    ws_phones,
    ws_access_users,
    ws_access_save,
    ws_import_apply,
)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register Swizzle's websocket commands once per HA run."""
    for command in COMMANDS:
        websocket_api.async_register_command(hass, command)
    websocket_guest.async_register(hass)
