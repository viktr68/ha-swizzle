"""Actions for automations, scripts and other apps (SPEC §8c).

Names and ids both work: `drink: Negroni` or `drink: negroni`. A name that fits several things changes
nothing and says what it could have meant, since nobody is there to be asked. Each action carries an
`access` mark, as the websocket commands do (SPEC §10).
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from dataclasses import dataclass
import inspect
from typing import Any

import voluptuous as vol

from homeassistant.auth.models import User
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from . import access, bars, bought, can_make, find, mean, pour_logged, pours, recipes, shopping, spoken, strength
from .const import DOMAIN
from .messages import SwizzleError
from .naming import Names
from .records import Record
from .storage import SwizzleData

STATUSES = ("have", "low", "out")
SHARED_BAR = "shared"  # in the `bar` field: what all bars share


@dataclass
class Call:
    """One call: the home, what was asked, and who asked."""

    store: SwizzleData
    call: ServiceCall
    user: User | None

    def __post_init__(self) -> None:
        self.data = self.store.data
        self.t = spoken.texts(self.store.hass, self.call.data.get("language") or self.store.hass.config.language)
        self.names = Names(self.data, self.t.language)
        self.used = mean.in_use(self.data)

    def get(self, field: str) -> Any:
        return self.call.data.get(field)

    # --- What the names mean. Written ones have to be right, give or take a plural. ---

    def drink(self) -> str:
        said = self.get("drink")
        found = mean.the_drinks(self.data, self.t.words, self.t.language, said, find.ALIKE)
        if not found:
            raise SwizzleError("drink_unknown", name=said)
        if len(found) > 1:
            raise SwizzleError("which_drink", name=said, list=self.t.join([self.names.drink(one) for one in found], "or"))
        return found[0]

    def version(self, drink_id: str) -> Record:
        """The one that is named, else the house version."""
        if (said := self.get("version")) is None:
            return recipes.house_version(self.data, drink_id)
        found = mean.the_versions(self.data, self.t.words, self.t.language, drink_id, said)
        if len(found) != 1:
            has = [self.names.version(one) for one in recipes.versions_of(self.data, drink_id)]
            raise SwizzleError("version_unknown", drink=self.names.drink(drink_id), list=self.t.join(has, "or"))
        return recipes.version(self.data, found[0])

    def bar(self) -> str | None:
        """The bar that is named; None when none is."""
        if (said := self.get("bar")) is None:
            return None
        found = mean.the_bars(self.data, self.t.words, said, find.ALIKE)
        if not found:
            raise SwizzleError("bar_unknown", name=said)
        if not (used := [one for one in found if one in self.used]):
            raise SwizzleError("bar_away", bar=self.names.bar(found[0]))
        if len(used) > 1:
            raise self.which_bar([*used])
        return used[0]

    def which_bar(self, places: list[str | None]) -> SwizzleError:
        named = [self.names.bar(one) if one else SHARED_BAR for one in places]
        return SwizzleError("which_bar", list=self.t.join(named, "or"))

    def things(self, said: str) -> mean.Things:
        things = mean.Things(self.data, self.t.words, self.t.language, said, find.ALIKE)
        if not things:
            raise SwizzleError("item_unknown", name=said)
        return things

    def item(self) -> Record:
        """The one item that is named, at the bar that is named or at any in use."""
        said = self.get("item")
        if said in self.data["items"]:
            return self.data["items"][said]
        if self.get("bar") == SHARED_BAR:
            places: list[str | None] = [None]
        else:
            places = [one] if (one := self.bar()) else [*self.used, None]
        if not (items := self.things(said).items(places)):
            raise SwizzleError("item_unknown", name=said)
        return self.one_of(said, items)

    def one_of(self, said: str, items: list[Record]) -> Record:
        try:
            return mean.the_one(self.names, self.t.words, said, items)
        except mean.Several as err:
            if err.bars:
                raise self.which_bar(err.bars) from err
            if len(err.named) == 1:
                raise SwizzleError("several_alike", name=err.named[0]) from err
            raise SwizzleError("which_item", name=said, list=self.t.join(err.named, "or")) from err


type Action = Callable[[Call], ServiceResponse | Awaitable[ServiceResponse]]


# --- What only reads ----------------------------------------------------------


@access.reads
def what_can_i_make(call: Call) -> ServiceResponse:
    """What can be had now. Its answer is a promise to other apps: see can_make.py."""
    language = call.get("language") or call.store.hass.config.language
    return {"entries": can_make.entries(call.data, call.store.matches, language)}


@access.reads
def get_recipe(call: Call) -> ServiceResponse:
    """One recipe: the house version, or the one that is named."""
    drink_id = call.drink()
    version, units = call.version(drink_id), call.store.settings["units"]
    percent = strength.of_drink(call.data, version)
    return {
        "drink_id": drink_id,
        "version_id": version["id"],
        "name": call.names.drink(drink_id),
        "version": call.names.version(version),
        "families": list(recipes.drink(call.data, drink_id)["families"]),
        "serves": version["serves"],
        "method": version["method"],
        "ice": version["ice"],
        "glass": call.names.glass(version),
        "lines": spoken.facts(call.t, call.data, version["lines"], units),
        "garnish": spoken.facts(call.t, call.data, version["garnish"], units),
        "abv": None if percent is None else round(percent),
        "alcohol": strength.has_alcohol(call.data, version),
        "text": spoken.recipe(call.t, call.data, version, units),
        "path": can_make.path_to("drinks", "drink", drink_id),
    }


# --- What changes something -----------------------------------------------------


@access.own
def log_pour(call: Call) -> ServiceResponse:
    """Log a drink that was made, or something that was served as it is. It is the caller's own; from an
    automation it is nobody's."""
    values: Record = {key: call.get(key) for key in ("servings", "notes", "rating", "for") if call.get(key) is not None}
    if (made_on := call.get("made_on")) is not None:
        values["made_on"] = pours.utc(made_on if made_on.tzinfo else made_on.replace(tzinfo=dt_util.get_default_time_zone()))
    if call.get("drink") is not None:
        version_id = call.version(call.drink())["id"]
        places = [bar] if (bar := call.bar()) else mean.places_to_make(call.data, call.store.matches, version_id)
        values["version_id"] = version_id
    else:
        item = call.item()
        places = [bar] if (bar := item["bar_id"] or call.bar()) else call.used
        values |= {"item_id": item["id"], "serving": call.get("serving")}
    if len(places) > 1:
        raise call.which_bar([*places])
    values["bar_id"] = places[0]
    pour = pour_logged.async_log(call.store, values, call.user and call.user.id, call.user and call.user.name)
    call.store.async_changed()
    return {"pour_id": pour["id"], "version_id": pour["version_id"], "item_id": pour["item_id"], "bar_id": pour["bar_id"]}


@access.marked_shared
def set_item_status(call: Call) -> ServiceResponse:
    """What one tap in the Bar does. It doesn't touch the shopping list."""
    item = call.item()
    bars.set_status(call.data, item["id"], call.get("status"), dt_util.now().date())
    call.store.async_changed()
    return {"item_id": item["id"], "name": call.names.item(item), "status": call.get("status"), "bar_id": item["bar_id"]}


@access.marked_shared
async def add_to_shopping_list(call: Call) -> ServiceResponse:
    """Put ingredients or bottles on the to-do list picked in Settings."""
    listing = Names(call.data, call.store.hass.config.language)
    texts: list[str] = []
    what: dict[str, Record] = {}
    for said in call.get("items"):
        things = call.things(said)
        # Every one that is written the same way on the list is the same thing to buy.
        items = things.items([*call.data["bars"], None])
        wanted = {shopping.text_for(listing, item_id=one["id"]) for one in items}
        if things.only and (len(wanted) != 1 or not things.brand):
            items, wanted = [], {things.brand or shopping.text_for(listing, ingredient_id=things.only)}
        if len(wanted) != 1:
            named = [call.names.ingredient(one) for one in things.ingredients] or sorted(wanted)
            raise SwizzleError("which_item", name=said, list=call.t.join(named, "or"))
        texts.extend(wanted)
        # A brand that no bar has isn't any bottle of its kind.
        if items or not things.brand:
            what[texts[-1]] = bought.what_for(call.data, [one["id"] for one in items], things.only)
    return dict(await shopping.async_add(call.store, texts, call.call.context, what))


# --- Registering them -------------------------------------------------------------

TEXT = vol.All(cv.string, vol.Strip, vol.Length(min=1, max=200))
LANGUAGE = {vol.Optional("language"): TEXT}


def _stars(value: Any) -> float:
    stars = vol.Coerce(float)(value)
    if stars * 2 not in range(1, 11):
        raise vol.Invalid("expected stars from 0.5 to 5 in halves")
    return stars


ACTIONS: dict[str, tuple[Action, Any, SupportsResponse]] = {
    "what_can_i_make": (what_can_i_make, vol.Schema(LANGUAGE), SupportsResponse.ONLY),
    "get_recipe": (
        get_recipe,
        vol.Schema({vol.Required("drink"): TEXT, vol.Optional("version"): TEXT, **LANGUAGE}),
        SupportsResponse.ONLY,
    ),
    "log_pour": (
        log_pour,
        vol.All(
            vol.Schema(
                {
                    vol.Optional("drink"): TEXT,
                    vol.Optional("version"): TEXT,
                    vol.Optional("item"): TEXT,
                    vol.Optional("bar"): TEXT,
                    vol.Optional("servings"): vol.All(vol.Coerce(int), vol.Range(min=1, max=100)),
                    vol.Optional("serving"): vol.In(pours.SERVINGS),
                    vol.Optional("for"): TEXT,
                    vol.Optional("notes"): vol.All(cv.string, vol.Length(max=5000)),
                    vol.Optional("rating"): _stars,
                    vol.Optional("made_on"): cv.datetime,
                }
            ),
            cv.has_at_least_one_key("drink", "item"),
            cv.has_at_most_one_key("drink", "item"),
        ),
        SupportsResponse.OPTIONAL,
    ),
    "set_item_status": (
        set_item_status,
        vol.Schema({vol.Required("item"): TEXT, vol.Required("status"): vol.In(STATUSES), vol.Optional("bar"): TEXT}),
        SupportsResponse.OPTIONAL,
    ),
    "add_to_shopping_list": (
        add_to_shopping_list,
        vol.Schema({vol.Required("items"): vol.All(cv.ensure_list, [TEXT], vol.Length(min=1, max=100))}),
        SupportsResponse.OPTIONAL,
    ),
}


def _refused(key: str, **placeholders: str) -> ServiceValidationError:
    """In the user's language, since Home Assistant looks the text up."""
    return ServiceValidationError(
        translation_domain=DOMAIN, translation_key=key, translation_placeholders=placeholders or None
    )


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the actions; they stay for the whole run, and say so when Swizzle isn't loaded."""
    for name, (action, schema, response) in ACTIONS.items():
        hass.services.async_register(
            DOMAIN, name, _handler(hass, action), schema=schema, supports_response=response
        )


def _handler(hass: HomeAssistant, action: Action) -> Callable[[ServiceCall], Awaitable[ServiceResponse]]:
    async def handle(service_call: ServiceCall) -> ServiceResponse:
        if not (entries := hass.config_entries.async_loaded_entries(DOMAIN)):
            raise _refused("not_loaded")
        store: SwizzleData = entries[0].runtime_data.store
        user = await access.async_user(hass, service_call.context)
        try:
            # Only what is marked as reading or as the caller's own is open to a read-only user, so an
            # action whose mark was forgotten is refused too.
            if access.access_of(action) not in (access.READS, access.OWN):
                access.check_shared(store.data["settings"], user)
            answer = action(Call(store, service_call, user))
            if inspect.isawaitable(answer):
                answer = await answer
        except SwizzleError as err:
            raise _refused(err.key, **err.placeholders) from err
        return answer if service_call.return_response else None

    return handle

