"""What a Swizzle file holds and how it is checked (SPEC §11a): a backup of everything, or a recipe.

Nothing in a file is trusted. It is brought up to the present version by the same steps as the store,
every record is checked field by field, and what records say of each other has to be in the file or
built in. Nothing here touches the store.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable
import logging
from typing import Any

import voluptuous as vol

from . import bars, batches, blinds, bottling, catalog, collected, evenings, homemade, menus, plans, pours, recipes
from .const import COLLECTIONS, STORAGE_MINOR_VERSION, STORAGE_VERSION
from .fields import ABV, COUNTRIES, GLASS, GRAMS, KEEPS, LEFT, SERVE_C, SIZE, THERMOMETER, WAYS, above_zero, amount, day, moment, stars, whole
from .messages import SwizzleError
from .records import Data, Record
from .storage import empty_data, upgrade

_LOGGER = logging.getLogger(__name__)

FORMAT = "swizzle"
BACKUP = "backup"
RECIPE = "recipe"

LONGEST = 10_000  # characters; what was typed in the panel is shorter
MOST = 200_000  # records of one sort


def _words(value: Any) -> str | None:
    """Text as it is, or none."""
    if value is not None and (not isinstance(value, str) or len(value) > LONGEST):
        raise vol.Invalid("expected text")
    return value


def _named(value: Any) -> str:
    if not isinstance(value, str) or not value.strip() or len(value) > LONGEST:
        raise vol.Invalid("expected a name")
    return value


def _flag(value: Any) -> bool:
    if not isinstance(value, bool):
        raise vol.Invalid("expected true or false")
    return value


def _or_none(check: Any) -> Any:
    return vol.Any(None, check)


ID = vol.All(str, vol.Match(r"^[A-Za-z0-9_.\-]{1,64}\Z"))
WHEN = vol.All(moment, vol.NotIn([None]))
IDS = [ID]


def _with(defaults: Record, checks: Record) -> dict[Any, Any]:
    """Every field, with the value it has when the file leaves it out."""
    return {
        vol.Required(key) if default is ... else vol.Optional(key, default=_new(default)): checks[key]
        for key, default in defaults.items()
    }


def _new(value: Any) -> Any:
    """A list or a dict of its own for each record."""
    return (lambda: type(value)(value)) if isinstance(value, list | dict) else value


_MADE = {"id": ..., "created_at": ..., "updated_at": ..., "created_by": None}
_MADE_CHECKS = {"id": ID, "created_at": WHEN, "updated_at": WHEN, "created_by": _or_none(ID)}


def _record(defaults: Record, checks: Record) -> vol.Schema:
    """One of the user's records. What isn't known is left out."""
    return vol.Schema(_with({**defaults, **_MADE}, {**checks, **_MADE_CHECKS}), extra=vol.REMOVE_EXTRA)


LINE = vol.Schema(
    _with(
        {**catalog.LINE_DEFAULTS, "ingredient_id": ...},
        {
            "ingredient_id": ID,
            "amount": amount,
            "unit": vol.In(catalog.LISTS["units"]),
            "how": vol.In([None, *catalog.LISTS["hows"]]),
            "optional": _flag,
            "item_id": _or_none(ID),
            "note": _words,
        },
    ),
    extra=vol.REMOVE_EXTRA,
)
LINES = vol.All([LINE], vol.Length(max=200))
VERSION_CHECKS = {
    "name": _named,
    "based_on": _or_none(ID),
    "source": _words,
    "method": vol.In(catalog.LISTS["methods"]),
    "glass": GLASS,
    "glass_text": _words,
    "ice": vol.In(catalog.LISTS["ice"]),
    "serves": whole(1, 1000),
    "lines": vol.All(LINES, vol.Length(min=1)),
    "garnish": LINES,
    "notes": _words,
}
DRINK_CHECKS = {
    "name": _named,
    "aliases": [_named],
    "families": [vol.In(catalog.LISTS["families"])],
    "occasions": [vol.In(catalog.LISTS["occasions"])],
    "origins": [vol.In(COUNTRIES)],
    "riff_of": _or_none(ID),
    "photo_ids": IDS,
    "off_menu": _flag,
}
INGREDIENT_CHECKS = {
    "name": _named,
    "parent_id": _or_none(ID),
    "kind": vol.In(catalog.KINDS),
    "abv": ABV,
    "glass": vol.In([None, *catalog.GLASS_IDS]),
    "density": _or_none(above_zero(10)),
    "flavoured": _flag,
    "fresh_days": _or_none(KEEPS),
    "substitutes": IDS,
    "photo_ids": IDS,
    "serve_c": _or_none(SERVE_C),
    "homemade": _or_none(
        vol.Schema(
            _with(
                {**homemade.DEFAULTS, "lines": ..., "makes_ml": ...},
                {
                    "lines": vol.All(
                        [
                            vol.Schema(
                                {
                                    vol.Required("ingredient_id"): ID,
                                    vol.Required("amount"): vol.All(amount, vol.NotIn([None])),
                                    vol.Required("unit"): vol.In(homemade.UNITS),
                                },
                                extra=vol.REMOVE_EXTRA,
                            )
                        ],
                        vol.Length(min=1, max=200),
                    ),
                    "makes_ml": SIZE,
                    "fresh_days": _or_none(KEEPS),
                    "steps": vol.All([_named], vol.Length(max=200)),
                },
            ),
            extra=vol.REMOVE_EXTRA,
        )
    ),
}
_VERSION = {**catalog.VERSION_DEFAULTS, "name": ..., "glass": ..., "lines": ...}
_ITEM_CHECKS = {
    "bar_id": _or_none(ID),
    "ingredient_id": ID,
    "label": _words,
    "producer": _words,
    "vintage": _or_none(whole(0, 9999)),
    "abv": ABV,
    "status": vol.In(bars.STATUSES),
    "spares": whole(0, 99_999),
    "count": _or_none(whole(0, 999_999)),
    "size_ml": _or_none(SIZE),
    "remaining_ml": _or_none(LEFT),
    "empty_g": _or_none(GRAMS),
    "full_g": _or_none(GRAMS),
    "amount_at": moment,
    "bought_on": day,
    "opened_on": day,
    "best_before": day,
    "not_first": _flag,
    "homemade": _flag,
    "location": _or_none(ID),
    "serve": _flag,
    "glass": vol.In([None, *catalog.GLASS_IDS, recipes.OTHER]),
    "glass_text": _words,
    "notes": _words,
    "photo_ids": IDS,
    "off_menu": _flag,
    "unmixed": _flag,
    "ways": WAYS,
}
_NUMBER = vol.All(vol.Any(int, float), vol.Range(-1_000_000, 1_000_000))
_TOOK = vol.Schema(
    {
        "ml": _or_none(_NUMBER),
        "count": _or_none(_NUMBER),
        "amount_at": moment,
        "opened_on": day,
        "before": vol.Schema({"status": vol.In(bars.STATUSES), "opened_on": day}, required=True, extra=vol.REMOVE_EXTRA),
    },
    required=True,
    extra=vol.REMOVE_EXTRA,
)
_USED = vol.Schema(
    {"item_id": ID, "ml": _or_none(_NUMBER), "took": _or_none(_TOOK)}, required=True, extra=vol.REMOVE_EXTRA
)
_GONE = vol.Schema(
    {
        **{vol.Optional(key): _words for key in ("bar", "drink", "version", "label", "producer")},
        vol.Optional("serves"): whole(1, 1000),
        vol.Optional("batch"): LINES,
        vol.Optional("ingredient_id"): ID,
        vol.Optional("vintage"): _or_none(whole(0, 9999)),
    },
    extra=vol.REMOVE_EXTRA,
)
_POUR_CHECKS = {
    **{key: _or_none(ID) for key in ("version_id", "drink_id", "item_id", "bar_id", "made_by", "want_id", "evening_id", "batch_id")},
    "batch_at": moment,
    "made_on": WHEN,
    "servings": whole(1, 10_000),
    "serving": vol.In([None, *pours.SERVINGS]),
    "for": _words,
    "ratings": {ID: vol.All(stars, vol.NotIn([None]))},
    "notes": _words,
    "changes": _or_none(vol.Schema({vol.Required("lines"): LINES, vol.Required("garnish"): LINES}, extra=vol.REMOVE_EXTRA)),
    "items_used": [_USED],
    "photo_ids": IDS,
    "gone": _or_none(_GONE),
}


_ENTRY = vol.Schema({vol.Optional(key, default=None): _or_none(ID) for key in menus.KEYS}, extra=vol.REMOVE_EXTRA)

_PLANNED = vol.Schema(
    {
        **_ENTRY.schema,
        vol.Optional("count", default=None): _or_none(whole(0, plans.MOST_OF_ONE)),
        vol.Optional("on_menu", default=True): _flag,
    },
    extra=vol.REMOVE_EXTRA,
)


_NUMBERED = vol.Schema(
    _with(
        blinds.NUMBER_DEFAULTS,
        {**{key: _or_none(ID) for key in ("version_id", "drink_id", "item_id")}, "gone": _or_none(_GONE)},
    ),
    extra=vol.REMOVE_EXTRA,
)
_SCORES = [_or_none(stars)]
_GUEST = vol.Schema(
    _with({**blinds.GUEST_DEFAULTS, "id": ...}, {"id": ID, "name": _words, "scores": _SCORES, "phone": _flag}),
    extra=vol.REMOVE_EXTRA,
)


def _override(checks: Record) -> vol.Schema:
    return vol.Schema({vol.Required("id"): ID, **{vol.Optional(k): v for k, v in checks.items()}}, extra=vol.REMOVE_EXTRA)


RECORDS: dict[str, vol.Schema] = {
    "bars": _record(
        {"name": ..., "icon": bars.FIRST_BAR_ICON, "away": False, "notes": None},
        {"name": _named, "icon": vol.All(str, vol.Match(r"^mdi:[a-z0-9-]{1,60}\Z")), "away": _flag, "notes": _words},
    ),
    "ingredients": _record({**bars.INGREDIENT_DEFAULTS, "name": ..., "kind": ...}, INGREDIENT_CHECKS),
    "ingredient_overrides": _override({key: INGREDIENT_CHECKS[key] for key in ("glass", "density", "fresh_days", "substitutes", "serve_c", "homemade")}),
    "items": _record({**bars.ITEM_DEFAULTS, "ingredient_id": ...}, _ITEM_CHECKS),
    "drinks": _record(
        {**catalog.DRINK_DEFAULTS, "name": ..., "house_version_id": None}, {**DRINK_CHECKS, "house_version_id": _or_none(ID)}
    ),
    "drink_overrides": _override(
        {**{key: DRINK_CHECKS[key] for key in ("occasions", "origins", "photo_ids", "off_menu")}, "hidden": _flag, "house_version_id": _or_none(ID)}
    ),
    "versions": _record({**_VERSION, "drink_id": ..., "photo_ids": []}, {**VERSION_CHECKS, "drink_id": ID, "photo_ids": IDS}),
    "version_overrides": _override({"photo_ids": IDS}),
    "pours": _record({**pours.POUR_DEFAULTS, "made_on": ...}, _POUR_CHECKS),
    "batches": _record(
        {**batches.BATCH_DEFAULTS, "made_on": ..., "lines": ..., "put": ..., "ml": ...},
        {
            **{key: _or_none(ID) for key in ("version_id", "drink_id", "bar_id", "location")},
            "made_on": vol.All(day, vol.NotIn([None])),
            "drinks": whole(1, 10_000),
            "left": whole(0, 10_000),
            "left_at": moment,
            "size_ml": _or_none(SIZE),
            "ml": above_zero(100_000),
            "served": vol.In(bottling.SERVED),
            "water": vol.Any(0, above_zero(bottling.MOST_WATER)),
            **{key: VERSION_CHECKS[key] for key in ("lines", "garnish", "serves", "method", "ice", "notes")},
            "put": vol.All([whole(0, 199)], vol.Length(min=1), vol.Unique()),
            "items_used": [_USED],
            "gone": _or_none(_GONE),
        },
    ),
    "menus": _record(
        {**menus.MENU_DEFAULTS, "name": ...},
        {
            "name": _named,
            "entries": vol.All([_ENTRY], vol.Length(max=1000)),
            "bar_id": _or_none(ID),
            "only_makeable": _flag,
            "notes": _words,
        },
    ),
    "collections": _record(
        {**collected.COLLECTION_DEFAULTS, "name": ...},
        {"name": _named, "note": _words, "drink_ids": vol.All(IDS, vol.Unique())},
    ),
    "evenings": _record(
        {**evenings.EVENING_DEFAULTS, "started_at": ...},
        {
            "name": _words,
            "bar_id": _or_none(ID),
            "menu_id": _or_none(ID),
            "serves": vol.All([_ENTRY], vol.Length(max=1000)),
            "started_at": WHEN,
            "ended_at": moment,
            "notes": _words,
            "photo_ids": IDS,
            "gone": _or_none(vol.Schema({vol.Optional(key): _words for key in ("bar", "menu")}, extra=vol.REMOVE_EXTRA)),
        },
    ),
    "plans": _record(
        {**plans.PLAN_DEFAULTS, "starts_at": ...},
        {
            "name": _words,
            "bar_id": _or_none(ID),
            "starts_at": WHEN,
            "guests": whole(1, plans.MOST_GUESTS),
            "entries": vol.All([_PLANNED], vol.Length(max=1000)),
            "notes": _words,
            "gone": _or_none(vol.Schema({vol.Optional("bar"): _words}, extra=vol.REMOVE_EXTRA)),
        },
    ),
    "blind_tests": _record(
        blinds.BLIND_DEFAULTS,
        {
            "name": _words,
            "bar_id": _or_none(ID),
            "numbers": vol.All([_NUMBERED], vol.Length(min=blinds.LEAST, max=max(blinds.MOST.values()))),
            "scores": {ID: _SCORES},
            "guests": vol.All([_GUEST], vol.Length(max=blinds.MOST_WRITTEN + blinds.MOST_PHONES)),
            "revealed_at": WHEN,
        },
    ),
    "wants": _record(
        {"drink_id": None, "text": None, "note": None, "done_on": None},
        {"drink_id": _or_none(ID), "text": _words, "note": _words, "done_on": day},
    ),
    "bottles": _record(
        {"ingredient_id": ..., "label": ..., "size_ml": ..., "empty_g": None, "full_g": None},
        {"ingredient_id": ID, "label": _named, "size_ml": SIZE, "empty_g": _or_none(GRAMS), "full_g": _or_none(GRAMS)},
    ),
}
_PLACE = vol.Schema(
    {vol.Required("id"): ID, vol.Required("name"): _named, vol.Optional("sensor", default=None): _or_none(THERMOMETER)},
    extra=vol.REMOVE_EXTRA,
)
# The guest page's settings aren't here, so they never come in by a file (SPEC §7b).
SETTINGS = vol.Schema(
    {
        vol.Optional("units"): vol.In(["ml", "cl", "oz"]),
        vol.Optional("weights"): vol.In(["g", "oz"]),
        vol.Optional("scale"): _or_none(vol.All(str, vol.Match(r"^sensor\.[a-z0-9_]{1,200}\Z"))),
        vol.Optional("shopping_list"): _or_none(vol.All(str, vol.Match(r"^todo\.[a-z0-9_]{1,200}\Z"))),
        vol.Optional("shopping_low"): _flag,
        vol.Optional("glass_ml"): {vol.In(list(pours.GLASS_ML)): above_zero(2000)},
        vol.Optional("locations", default=list): [_PLACE],
        vol.Optional("read_only_users", default=list): IDS,
    },
    extra=vol.REMOVE_EXTRA,
)
PEOPLE = vol.Schema({ID: _named})
# What stays out of a file, and stays as it is when one is imported.
OF_THIS_HOME = ("guest_pages", "tag_links", "list_entries")


# --- Reading one -----------------------------------------------------------------


def header(raw: Any) -> str:
    """Which kind of file it is, or why it can't be read at all."""
    if not isinstance(raw, dict) or raw.get("format") != FORMAT or raw.get("kind") not in (BACKUP, RECIPE):
        raise SwizzleError("import_not_ours")
    version, minor = raw.get("version"), raw.get("minor_version")
    if any(not isinstance(one, int) or isinstance(one, bool) or one < 1 for one in (version, minor)):
        raise SwizzleError("import_damaged")
    if (version, minor) > (STORAGE_VERSION, STORAGE_MINOR_VERSION):
        raise SwizzleError("import_newer")
    return raw["kind"]


def _checked[T](check: Callable[[Any], T], value: Any) -> T:
    try:
        return check(value)
    except vol.Invalid as err:
        # Where, for whoever has to find out; not what it says there.
        _LOGGER.warning("A file was refused because of what it says at: %s", " > ".join(map(str, err.path)) or "its start")
        raise SwizzleError("import_damaged") from err


def _known(ids: Iterable[str | None], *where: Iterable[str]) -> None:
    """What records speak of has to be somewhere."""
    there = set().union(*where)
    if any(one is not None and one not in there for one in ids):
        raise SwizzleError("import_damaged")


def _ingredients(ids: Iterable[str], own: Iterable[str]) -> None:
    there = {*catalog.INGREDIENTS, *own}
    if (one := next((one for one in ids if one not in there), None)) is not None:
        raise SwizzleError("import_unknown_ingredient", name=one)


def _no_loops(own: dict[str, Record]) -> None:
    """Nothing is above itself in the tree, and a kind is that of what is above it."""
    for record in own.values():
        seen, one = {record["id"]}, record["parent_id"]
        while one is not None and one in own:
            if one in seen:
                raise SwizzleError("import_damaged")
            seen.add(one)
            one = own[one]["parent_id"]
        above = record["parent_id"]
        if above and (own.get(above) or catalog.INGREDIENTS[above])["kind"] != record["kind"]:
            raise SwizzleError("import_damaged")


def backup(raw: Record) -> tuple[Data, dict[str, str]]:
    """The data in a backup as this version keeps it, checked, and the names of its users."""
    given = raw.get("data")
    if not isinstance(given, dict):
        raise SwizzleError("import_damaged")
    # A guest page has no business in a file, whoever wrote it there (SPEC §7b), nor have tags and
    # the entries on a to-do list: they are those of another Home Assistant.
    old = {name: given[name] for name in empty_data() if name in given and name not in OF_THIS_HOME}
    if any(not isinstance(part, dict) for part in old.values()):
        raise SwizzleError("import_damaged")
    if any(not isinstance(one, dict) for name in COLLECTIONS for one in old.get(name, {}).values()):
        raise SwizzleError("import_damaged")
    old = upgrade(old, raw["minor_version"])
    # A blind test that isn't revealed has no business in a file either: it would tell (SPEC §7c).
    old["blind_tests"] = {one: test for one, test in old["blind_tests"].items() if test.get("revealed_at")}

    data = empty_data()
    for name, check in RECORDS.items():
        if len(old[name]) > MOST:
            raise SwizzleError("import_damaged")
        data[name] = {one: _checked(check, record) for one, record in old[name].items()}
        if any(one != record["id"] for one, record in data[name].items()):
            raise SwizzleError("import_damaged")
    # What a bottle weighed is kept also when its ingredient is gone, and then says nothing.
    known = {*catalog.INGREDIENTS, *data["ingredients"]}
    data["bottles"] = {one: record for one, record in data["bottles"].items() if record["ingredient_id"] in known}
    data["settings"] = _checked(SETTINGS, old["settings"])
    data["favourites"] = _checked(vol.Schema({ID: IDS}), old["favourites"])
    _hangs_together(data)
    return data, _checked(PEOPLE, raw.get("people") or {})


def _is_a_number(one: Record) -> bool:
    """A number of a blind test is a version, an item, or the name of one that is gone."""
    gone = one["gone"] or {}
    if one["version_id"] is None and one["item_id"] is None:
        return bool(gone.get("version")) or "ingredient_id" in gone
    return one["version_id"] is None or one["item_id"] is None


def _hangs_together(data: Data) -> None:
    own, drinks, versions = data["ingredients"], data["drinks"], data["versions"]
    lines = [line for one in versions.values() for line in (*one["lines"], *one["garnish"])]
    mixed = data["batches"].values()
    lines += [line for one in mixed for line in (*one["lines"], *one["garnish"])]
    if any(one["left"] > one["drinks"] or max(one["put"]) >= len(one["lines"]) for one in mixed):
        raise SwizzleError("import_damaged")
    poured = [one["changes"] for one in data["pours"].values() if one["changes"]]
    lines += [line for one in data["pours"].values() for line in (one["gone"] or {}).get("batch") or ()]
    lines += [line for made in poured for line in (*made["lines"], *made["garnish"])]
    items = data["items"].values()
    numbers = [one for test in data["blind_tests"].values() for one in test["numbers"]]
    _ingredients(
        [
            *(one["ingredient_id"] for one in (*items, *lines)),
            *(one["parent_id"] for one in own.values() if one["parent_id"]),
            *(swap for one in (*own.values(), *data["ingredient_overrides"].values()) for swap in one.get("substitutes") or ()),
            *data["ingredient_overrides"],
            *(
                line["ingredient_id"]
                for one in (*own.values(), *data["ingredient_overrides"].values())
                if one.get("homemade")
                for line in one["homemade"]["lines"]
            ),
            *(
                gone["ingredient_id"]
                for one in (*data["pours"].values(), *numbers)
                if (gone := one["gone"]) and "ingredient_id" in gone
            ),
        ],
        own,
    )
    _no_loops(own)
    if not data["bars"] or all(one["away"] for one in data["bars"].values()):
        raise SwizzleError("import_damaged")
    at_a_bar = (*items, *(one for name in ("pours", "batches", "evenings", "plans", "menus", "blind_tests") for one in data[name].values()))
    _known((one["bar_id"] for one in at_a_bar), data["bars"])
    _known((one["menu_id"] for one in data["evenings"].values()), data["menus"])
    _known((one["evening_id"] for one in data["pours"].values()), data["evenings"])
    _known((one["batch_id"] for one in data["pours"].values()), data["batches"])
    _known((one["location"] for one in (*items, *mixed)), (place["id"] for place in data["settings"]["locations"]))
    for name, built_in in (("ingredients", catalog.INGREDIENTS), ("drinks", catalog.DRINKS), ("versions", catalog.VERSIONS)):
        if not built_in.keys().isdisjoint(data[name]):
            raise SwizzleError("import_damaged")
    _known(data["drink_overrides"], catalog.DRINKS)
    _known(data["version_overrides"], catalog.VERSIONS)
    pours_ = data["pours"].values()
    speaks_of = [one["drink_id"] for one in (*versions.values(), *data["wants"].values(), *pours_, *mixed, *numbers)]
    speaks_of += [drink_id for one in data["collections"].values() for drink_id in one["drink_ids"]]
    _known([*speaks_of, *(one["riff_of"] for one in drinks.values())], drinks, catalog.DRINKS)
    of = {**{one: v["drink_id"] for one, v in catalog.VERSIONS.items()}, **{one: v["drink_id"] for one, v in versions.items()}}
    _known((one["version_id"] for one in (*pours_, *mixed, *numbers)), of)
    on_menus = [one for menu in data["menus"].values() for one in menu["entries"]]
    planned = [one for plan in data["plans"].values() for one in plan["entries"]]
    planned += [one for evening in data["evenings"].values() for one in evening["serves"]]
    if any(sum(one[key] is not None for key in menus.KEYS) != 1 for one in (*on_menus, *planned)):
        raise SwizzleError("import_damaged")
    _known((one["version_id"] for one in (*on_menus, *planned)), of)
    _known((one["item_id"] for one in (*on_menus, *planned)), data["items"])
    _ingredients((one["ingredient_id"] for one in planned if one["ingredient_id"]), own)
    _known((one["ingredient_id"] for one in on_menus), menus.ALWAYS)
    if any(one["ended_at"] and one["ended_at"] <= one["started_at"] for one in data["evenings"].values()):
        raise SwizzleError("import_damaged")
    _known((one["based_on"] for one in versions.values()), of)
    for drink_id, one in (*drinks.items(), *data["drink_overrides"].items()):
        if (house := one.get("house_version_id")) and of.get(house) != drink_id:
            raise SwizzleError("import_damaged")
    if set(drinks) - set(of.values()):
        raise SwizzleError("import_damaged")  # a drink always has a version
    used = (use["item_id"] for one in (*pours_, *mixed) for use in one["items_used"])
    _known([*(line["item_id"] for line in lines), *(one["item_id"] for one in (*pours_, *numbers)), *used], data["items"])
    if any((one["drink_id"] is None) == (one["text"] is None) for one in data["wants"].values()):
        raise SwizzleError("import_damaged")
    for test in data["blind_tests"].values():
        rows = [*test["scores"].values(), *(one["scores"] for one in test["guests"])]
        if any(len(row) != len(test["numbers"]) for row in rows) or not all(map(_is_a_number, test["numbers"])):
            raise SwizzleError("import_damaged")
    data["favourites"] = {who: [one for one in ids if one in of] for who, ids in data["favourites"].items()}


# --- A recipe -----------------------------------------------------------------------

_RECIPE = vol.Schema(
    {
        vol.Required("drink"): vol.Schema(
            _with(
                {**{key: value for key, value in catalog.DRINK_DEFAULTS.items() if key not in recipes.OF_THE_HOME}, "id": ..., "name": ...},
                {**DRINK_CHECKS, "id": ID},
            ),
            extra=vol.REMOVE_EXTRA,
        ),
        vol.Required("versions"): vol.All(
            [vol.Schema(_with({**_VERSION, "id": ...}, {**VERSION_CHECKS, "id": ID}), extra=vol.REMOVE_EXTRA)],
            vol.Length(min=1, max=200),
        ),
        vol.Optional("ingredients", default=list): vol.All(
            [
                vol.Schema(
                    _with(
                        {
                            **{key: value for key, value in bars.INGREDIENT_DEFAULTS.items() if key not in bars.INGREDIENT_OF_THE_HOME},
                            **{"id": ..., "name": ..., "kind": ...},
                        },
                        {**INGREDIENT_CHECKS, "id": ID},
                    ),
                    extra=vol.REMOVE_EXTRA,
                )
            ],
            vol.Length(max=200),
        ),
        vol.Optional("rating", default=None): _or_none(
            vol.Schema({vol.Required("average"): vol.All(vol.Any(int, float), vol.Range(0, 5)), vol.Required("count"): whole(1, 1_000_000)})
        ),
    },
    extra=vol.REMOVE_EXTRA,
)


def recipe(raw: Record) -> Record:
    """A recipe that was shared, checked: the drink, its versions, and the ingredients they need."""
    found: Record = _checked(_RECIPE, {key: raw[key] for key in ("drink", "versions", "ingredients", "rating") if key in raw})
    own = {one["id"]: one for one in found["ingredients"]}
    if len(own) != len(found["ingredients"]) or not catalog.INGREDIENTS.keys().isdisjoint(own):
        raise SwizzleError("import_damaged")
    ids = [one["id"] for one in found["versions"]]
    if len(set(ids)) != len(ids):
        raise SwizzleError("import_damaged")
    lines = [line for one in found["versions"] for line in (*one["lines"], *one["garnish"])]
    _ingredients([*(line["ingredient_id"] for line in lines), *(one["parent_id"] for one in own.values() if one["parent_id"])], own)
    _no_loops(own)
    # What is in somebody else's bar means nothing here, whoever wrote the file.
    for line in lines:
        line["item_id"] = None
    for version in found["versions"]:
        version["based_on"] = version["based_on"] if version["based_on"] in ids else None
    drink = found["drink"]
    drink["riff_of"] = drink["riff_of"] if drink["riff_of"] in catalog.DRINKS else None
    return found
