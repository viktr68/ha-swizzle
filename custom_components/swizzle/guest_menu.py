"""What Swizzle's guest pages show: the drinks, and what is served as it is (SPEC §7b). The pages themselves
are `guest.py`. Each is at a bar, and everything here is about the bar in its `options`.

Guests get the fields listed here and nothing else. A new field on a drink or an item never reaches them
by itself, and tests/test_guest_menu.py fails when an answer holds one that isn't on its list.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.util import dt as dt_util

from . import access, bars, blinds, can_make, catalog, happenings, menus, orders, photos, recipes, serving, strength, thermometers
from .fields import stars
from .guest import GuestError
from .matching import GROUPS, WATER
from .messages import SwizzleError, send_error
from .naming import Names
from .records import Record
from .storage import SwizzleData

STORED = "guest_pages"
# Before the name of a studio picture (SPEC §4d), where a photo has its id. As in frontend/src/studio.ts.
STUDIO = "studio-"
# The same for the picture of an ingredient (SPEC §4c).
INGREDIENT = "ingredient-"

OPTIONS = vol.Schema(
    {
        # None is the first one in use, and is kept as that one.
        vol.Optional("bar_id", default=None): vol.Any(None, str),
        # None is whatever can be made there.
        vol.Optional("menu_id", default=None): vol.Any(None, str),
        vol.Optional("leave_out", default=list): vol.All([vol.In([*GROUPS, WATER])], vol.Unique()),
        # What can no longer be made drops off instead of being marked.
        vol.Optional("drop", default=False): bool,
        # Show how cold it is where what is served as it is stands (SPEC §6c).
        vol.Optional("cold", default=False): bool,
        # What guests may do besides looking, and whether they are handed the link to Vitola's page.
        vol.Optional("orders", default=False): bool,
        vol.Optional("blind", default=False): bool,
        vol.Optional("vitola", default=False): bool,
    }
)


# What a guest can send, whole: anything more or else is refused.
_ID = vol.All(str, vol.Length(min=1, max=64))
ORDER = vol.Schema({vol.Required("order"): _ID, vol.Optional("name"): vol.Any(None, str)})
TAKE_BACK = vol.Schema({vol.Required("take_back"): _ID})
SCORES = vol.Schema({vol.Required("blind"): _ID, vol.Required("scores"): vol.All([stars], vol.Length(max=max(blinds.MOST.values())))})


def _checked(schema: vol.Schema, sent: dict[str, Any]) -> dict[str, Any]:
    try:
        return schema(sent)
    except vol.Invalid as err:
        raise ValueError("not as it should be") from err


class DrinkMenu:
    """The `Product` of Swizzle's guest page."""

    other = "vitola"

    def __init__(self, store: SwizzleData) -> None:
        self.store = store

    # ----- the record ----------------------------------------------------------------

    @property
    def remote_allowed(self) -> bool:
        return bool(self.store.data["settings"].get(access.GUEST_REMOTE))

    def place(self, options: dict[str, Any]) -> str:
        return options["bar_id"]

    def load(self) -> dict[str, dict[str, Any]]:
        return self.store.data[STORED]

    async def save(self, place: str, record: dict[str, Any] | None) -> None:
        if record is None:
            self.store.data[STORED].pop(place, None)
        else:
            self.store.data[STORED][place] = record
        self.store.async_changed()
        await self.store.async_flush()

    def options(self, values: dict[str, Any]) -> dict[str, Any]:
        try:
            options = OPTIONS(values)
        except vol.Invalid as err:
            raise GuestError("guest_options") from err
        data = self.store.data
        if options["bar_id"] is None:
            options["bar_id"] = bars.first_in_use(data)
        if (bar := data["bars"].get(options["bar_id"])) is None:
            raise GuestError("not_found")
        if bar["away"]:
            raise GuestError("bar_away", bar=bar["name"])
        if options["menu_id"] is not None and options["menu_id"] not in data["menus"]:
            raise GuestError("not_found")
        return options

    def links_other(self, options: dict[str, Any]) -> bool:
        return bool(options["vitola"])

    # ----- what guests send in (SPEC §7b) ------------------------------------------------

    def takes(self, options: dict[str, Any]) -> bool:
        return bool(options["orders"] or options["blind"])

    def over(self, place: str) -> None:
        if self.store.orders.clear(place):
            self.store.async_orders_changed()

    def receive(self, options: dict[str, Any], visitor: str, sent: dict[str, Any]) -> dict[str, Any]:
        names = self._names(None)
        if options["orders"] and "order" in sent:
            happenings.order_received(self.store, self._order(options, visitor, _checked(ORDER, sent)))
        elif options["orders"] and "take_back" in sent:
            self.store.orders.take_back(options["bar_id"], visitor, _checked(TAKE_BACK, sent)["take_back"])
        elif options["blind"] and "blind" in sent:
            return {"blind": self._scored(options, visitor, _checked(SCORES, sent), names)}
        else:
            raise ValueError("nothing that is taken")
        self.store.async_orders_changed()
        return {"orders": self._asked_for(options, visitor)}

    def _order(self, options: dict[str, Any], visitor: str, sent: dict[str, Any]) -> orders.Order:
        # What guests see now, by the same rules, so nothing else can be asked for.
        there = {found[1]: found[0] for one in self._shown(options) if one["can"] and (found := orders.key_of(one))}
        name = orders.clean_name(sent.get("name"))
        if (key := there.get(sent["order"])) is None:
            raise GuestError("order_out")
        return self.store.orders.add(options["bar_id"], visitor, sent["order"], key, name)

    def _asked_for(self, options: dict[str, Any], visitor: str) -> list[dict[str, Any]]:
        """What one phone asked for on this page, by the id of its entry, and how it went."""
        asked = self.store.orders.of(options["bar_id"], visitor)
        return [{"id": one.id, "entry_id": one.entry_id, "state": one.state} for one in asked]

    def _blind_test(self, options: dict[str, Any]) -> Record | None:
        if not options["blind"]:
            return None
        now, page = dt_util.utcnow(), self.load().get(options["bar_id"])
        since = dt_util.parse_datetime(page["started_at"]) if page else None
        return blinds.on_the_page(self.store.data, options["bar_id"], since or now, now)

    def _scored(self, options: dict[str, Any], visitor: str, sent: dict[str, Any], names: Names) -> dict[str, Any]:
        test = self._blind_test(options)
        if test is None or test["id"] != sent["blind"] or test["revealed_at"] is not None:
            raise GuestError("blind_over")
        try:
            if not blinds.score_by_phone(test, visitor, sent["scores"]):
                raise GuestError("blind_enough")
        except SwizzleError as err:
            raise ValueError("scores") from err
        self.store.async_changed(bar=False)
        return blinds.for_guests(test, names, visitor)

    def refuse(self, connection: Any, msg_id: int, err: GuestError) -> None:
        send_error(connection, msg_id, err.key, err.key, **err.params)

    # ----- what guests see --------------------------------------------------------------

    def _shown(self, options: dict[str, Any]) -> list[dict[str, Any]]:
        found = menus.shown(self.store.data, self.store.matches, options["bar_id"], options["menu_id"])
        out = options["leave_out"]
        return [
            one
            for one in found
            if one["group"] not in out
            and not (WATER in out and one["version_id"] is None and one["item_id"] is None)
            and (one["can"] or not options["drop"])
        ]

    def _names(self, language: str | None) -> Names:
        return Names(self.store.data, language or self.store.hass.config.language)

    def view(self, options: dict[str, Any], language: str | None, visitor: str | None = None) -> dict[str, Any]:
        names = self._names(language)
        menu = self.store.data["menus"].get(options["menu_id"])
        test = self._blind_test(options)
        return {
            "title": menu["name"] if menu else names.table["guest_title"],
            "entries": self._entries(options, names),
            "ordering": options["orders"],
            "orders": self._asked_for(options, visitor) if options["orders"] and visitor else [],
            "blind": blinds.for_guests(test, names, visitor) if test else None,
        }

    def _entries(self, options: dict[str, Any], names: Names) -> list[dict[str, Any]]:
        entries = [self._entry(one, options["bar_id"], names) for one in self._shown(options)]
        # A page that was on before there was such a choice hasn't got it.
        if options.get("cold"):
            for entry in entries:
                entry["temperature"] = self._temperature(entry["id"])
        if options["menu_id"] is None:
            # Nobody has put these in an order: by name, tap water last as before.
            order = ["drink", *GROUPS]
            entries.sort(key=lambda one: (order.index(one["group"]), one["id"] == WATER, one["name"].casefold()))
        return entries

    def _temperature(self, entry_id: str) -> str | None:
        """How cold it is, as it is written: only while that is just right, and never which sensor says so."""
        data = self.store.data
        if (item := data["items"].get(entry_id)) is None or (at := self.store.temperatures.get(item["location"])) is None:
            return None
        best = serving.best(data, item["ingredient_id"])
        if best is None or serving.suits(best, at) != serving.RIGHT:
            return None
        return thermometers.shown(self.store.hass, at)

    def facts(self, options: dict[str, Any], language: str | None) -> list[dict[str, Any]]:
        """What can be had from the page's menu, for Vitola's picker. The names of the fields are a
        promise, and mean what they do in can_make.py: added to, never renamed (SPEC §7b)."""
        data, found = self.store.data, []
        for one in self._entries({**options, "drop": True}, self._names(language)):
            if one["group"] == "drink":
                main = can_make.base(data, recipes.version(data, one["id"]))
            else:
                main = WATER if one["id"] == WATER else data["items"][one["id"]]["ingredient_id"]
            if one["abv"] is None and not one["alcohol"]:
                one["abv"] = 0
            found.append(
                {
                    "type": "drink" if one["group"] == "drink" else "served",
                    **{key: one[key] for key in ("name", "group", "families", "style", "abv", "alcohol")},
                    "base": can_make.line(data, main),
                }
            )
        return found

    def _entry(self, one: dict[str, Any], bar_id: str, names: Names) -> dict[str, Any]:
        data = self.store.data
        # Every entry says the same things, so that none stands out by what it lacks.
        entry: dict[str, Any] = {
            **dict.fromkeys(("id", "name", "photo_id", "group", "glass", "glass_name", "abv", "producer", "style", "vintage", "temperature")),
            **{"alcohol": False, "ways": [], "ingredients": [], "families": [], "occasions": [], "unavailable": not one["can"]},
            "group": one["group"],
        }
        if one["version_id"] is not None:
            version = recipes.version(data, one["version_id"])
            drink = recipes.drink(data, version["drink_id"])
            entry |= {
                "id": version["id"],
                "name": names.drink(drink["id"]),
                "photo_id": self._photo_id(one),
                "glass": version["glass"],
                "glass_name": names.glass(version),
                "ingredients": self._ingredients(version, one["batch_id"], bar_id, names),
                "abv": None if (percent := strength.of_drink(data, version)) is None else round(percent),
                "alcohol": strength.has_alcohol(data, version),
                "families": list(drink["families"]),
                "occasions": list(recipes.occasions_of(data, drink["id"])),
            }
        elif one["item_id"] is not None:
            item = data["items"][one["item_id"]]
            glass, glass_name = self._glass_of(item, names)
            percent = strength.of_item(data, item)
            kind = bars.ingredient(data, item["ingredient_id"])["kind"]
            style = names.ingredient(item["ingredient_id"])
            entry |= {
                "id": item["id"],
                "name": names.item(item),
                "photo_id": self._photo_id(one),
                "glass": glass,
                "glass_name": glass_name,
                "abv": percent,
                "alcohol": kind in strength.ALCOHOLIC if percent is None else percent >= strength.WITHOUT,
                "producer": item["producer"],
                "style": style if item["label"] else None,
                "vintage": item["vintage"],
                "ways": bars.ways(data, item),
            }
        else:
            glass = self._style_glass(WATER) or catalog.LISTS["kind_glass"].get("mixer")
            entry |= {"id": WATER, "name": names.ingredient(WATER), "photo_id": self._photo_id(one), "glass": glass, "glass_name": self._glass_name(glass, names)}
        return entry

    def _ingredients(self, version: Record, batch_id: str | None, bar_id: str, names: Names) -> list[str]:
        """What goes in, with what stands in for it, as it is written in a sentence. Not how much, nor
        which bottle, nor what is said about it."""
        at = self.store.matches["bars"][bar_id]
        if batch_id is not None:
            # What is in the bottle is in it, whatever became of the recipe or the bar since.
            instead = {one["for"]: one["use"] for one in at["batches"][batch_id]["swaps"]}
            batch = self.store.data["batches"][batch_id]
            put = set(batch["put"])
            asked = [(n in put, line["ingredient_id"]) for n, line in enumerate(batch["lines"])]
            used = [one if inside else instead.get(one, one) for inside, one in asked]
            return list(dict.fromkeys(names.inline(one, names.one(one)) for one in used))
        match = at["versions"][version["id"]]
        found = []
        for line, how in zip(version["lines"], match["lines"], strict=True):
            one = how["use"] if how and how["how"] == "swap" else line["ingredient_id"]
            found.append(names.inline(one, names.one(one)))
        return list(dict.fromkeys(found))

    def _glass_of(self, item: Record, names: Names) -> tuple[str | None, str | None]:
        """What an item is served in: as it says itself, else its style, else its kind (SPEC §4b)."""
        if item["glass"] == recipes.OTHER:
            return recipes.OTHER, item["glass_text"]
        kind = bars.ingredient(self.store.data, item["ingredient_id"])["kind"]
        glass = item["glass"] or self._style_glass(item["ingredient_id"]) or catalog.LISTS["kind_glass"].get(kind)
        return glass, self._glass_name(glass, names)

    def _style_glass(self, ingredient_id: str) -> str | None:
        """The nearest one up the tree, by what the household says before what is built in."""
        data = self.store.data
        for one in bars.line_up(data, ingredient_id):
            glass = data["ingredient_overrides"].get(one, {}).get("glass") or bars.ingredient(data, one).get("glass")
            if glass:
                return glass
        return None

    @staticmethod
    def _glass_name(glass: str | None, names: Names) -> str | None:
        return names.table["glasses"].get(glass) if glass else None

    def _photo_id(self, one: dict[str, Any]) -> str | None:
        data = self.store.data
        if one["version_id"] is not None:
            if (photo_id := recipes.cover(data, one["version_id"])) in data["photos"]:
                return photo_id
            name = recipes.studio_picture(recipes.version(data, one["version_id"])["drink_id"])
            return f"{STUDIO}{name}" if name else None
        # Its own photo, else the nearest one of what it is, else the picture of that. The same as `cover` in model.ts.
        item = data["items"][one["item_id"]] if one["item_id"] else None
        ingredient_id = item["ingredient_id"] if item else WATER
        line = [bars.ingredient(data, up) for up in bars.line_up(data, ingredient_id)]
        for record in (item or {}, *line):
            if (photo_id := next(iter(record.get("photo_ids") or ()), None)) in data["photos"]:
                return photo_id
        name = bars.shared_picture(data, ingredient_id)
        return f"{INGREDIENT}{name}" if name else None

    def photo(self, options: dict[str, Any], photo_id: str) -> Path | None:
        """The small picture of something, only while that is on the menu."""
        if photo_id not in {self._photo_id(one) for one in self._shown(options)}:
            return None
        if photo_id.startswith(STUDIO):
            return catalog.STUDIO_DIR / f"{photo_id.removeprefix(STUDIO)}.webp"
        if photo_id.startswith(INGREDIENT):
            return catalog.INGREDIENT_DIR / f"{photo_id.removeprefix(INGREDIENT)}.webp"
        name = self.store.data["photos"][photo_id]["thumb"]
        if not name or Path(name).name != name:
            return None
        return photos.directory(self.store.hass) / name
