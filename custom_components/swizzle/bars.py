"""Bars, the items in them, and the user's own ingredients (SPEC §4, §6).

Plain functions on the store's data, with nothing of Home Assistant in them. They
raise `SwizzleError` before they change anything, so a refused change leaves no trace.
"""

from __future__ import annotations

from collections.abc import Iterator
from datetime import UTC, date, datetime
from typing import Any
from uuid import uuid4

from . import catalog, fresh, records
from .messages import SwizzleError
from .records import Data, Record

STATUSES = ("have", "low", "out")
FIRST_BAR_ICON = "mdi:glass-cocktail"

# What an item holds besides its id and who made it, with the values of a new one.
ITEM_DEFAULTS: Record = {
    "bar_id": None,  # shared by all bars
    "ingredient_id": None,
    "label": None,
    "producer": None,
    "vintage": None,
    "abv": None,
    "status": "have",
    "spares": 0,
    "count": None,
    "size_ml": None,  # one bottle (SPEC §6a, all optional)
    "remaining_ml": None,  # in the open one; the spares are full
    "empty_g": None,
    "full_g": None,
    "amount_at": None,  # since when the amount or the count is right: when somebody last said so
    "bought_on": None,
    "opened_on": None,
    "best_before": None,
    "not_first": False,  # left out of Use these first, until it is bought or opened again (SPEC §7c)
    "homemade": False,  # what is in it was made at home, until it is bought again (SPEC §6d)
    "location": None,
    "serve": False,
    "glass": None,  # as its style says (SPEC §4b)
    "glass_text": None,
    "notes": None,
    "photo_ids": [],
    "off_menu": False,  # kept off everything guests look at (SPEC §7b)
    "unmixed": False,  # kept out of drinks: no recipe counts it or suggests it (SPEC §4a, §5)
    "ways": None,  # how it is served as it is, such as on the rocks; None: as its style says (SPEC §4a)
}
# What makes two items the same thing at two bars (SPEC §4, Item: moving).
SAME_THING = ("ingredient_id", "label", "producer", "vintage")
# What part of an item takes along to a bar that doesn't have it yet.
IDENTITY = (
    *(*SAME_THING, "abv", "serve", "glass", "glass_text", "bought_on", "best_before"),
    *("size_ml", "empty_g", "full_g", "off_menu", "unmixed", "ways"),
)
# What was in the bottle that is in use, and when that was known.
CONTENTS = ("status", "count", "remaining_ml", "amount_at", "bought_on", "opened_on", "best_before", "not_first", "homemade")
WEIGHTS = ("empty_g", "full_g")


# What one of the user's own ingredients says, with the values of a new one.
INGREDIENT_DEFAULTS: Record = {
    "name": None,
    "parent_id": None,
    "kind": None,
    "abv": None,
    "glass": None,
    "density": None,
    "flavoured": False,  # counts only for a line that asks for it (SPEC §5)
    "fresh_days": None,  # as what is above it, else its kind (SPEC §6b)
    "substitutes": [],  # what may stand in for it (SPEC §5, rule 5)
    "photo_ids": [],  # the first goes before the shared picture (SPEC §4c)
    "serve_c": None,  # how cold it is best served, from and to in °C (SPEC §6c)
    "homemade": None,  # how the household makes it (SPEC §6d)
}
# What a recipe that is shared leaves out: it is about the home it comes from.
INGREDIENT_OF_THE_HOME = ("substitutes", "photo_ids", "homemade")


# --- First run -------------------------------------------------------------


def ensure_start(data: Data, language: str) -> bool:
    """A home starts with one bar and a few places (SPEC §4). True when something was added."""
    names = catalog.names_for(language)
    added = False
    if not data["bars"]:
        bar = records.new({"name": names["first_bar"], "icon": FIRST_BAR_ICON, "away": False, "notes": None}, None)
        data["bars"][bar["id"]] = bar
        added = True
    if "locations" not in data["settings"]:
        data["settings"]["locations"] = [{"id": uuid4().hex, "name": n, "sensor": None} for n in names["locations"]]
        added = True
    return added


def fill_in(data: Data) -> bool:
    """What minor version 16 added, where it isn't there yet (SPEC §6c). True when there was any."""
    places = [one for one in data["settings"].get("locations", ()) if "sensor" not in one]
    ingredients = [one for one in data["ingredients"].values() if "serve_c" not in one]
    for place in places:
        place["sensor"] = None
    for one in ingredients:
        one["serve_c"] = None
    return bool(places or ingredients)


# --- Bars ------------------------------------------------------------------


def save_bar(data: Data, values: Record, bar_id: str | None, user_id: str | None) -> Record:
    """Make a bar, or change one."""
    if bar_id is not None:
        return records.changed(records.get(data["bars"], bar_id), values)
    bar = records.new({"name": None, "icon": FIRST_BAR_ICON, "away": False, "notes": None, **values}, user_id)
    if not bar["name"]:
        raise SwizzleError("name_missing")
    data["bars"][bar["id"]] = bar
    return bar


def _only_one_in_use(data: Data, bar: Record) -> bool:
    return not bar["away"] and not any(
        not other["away"] for other in data["bars"].values() if other is not bar
    )


def put_away(data: Data, bar_id: str, away: bool) -> Record:
    """Put a bar away for a while, or bring it back. One bar always stays in use. Its guest page ends,
    since nothing is served there now."""
    bar = records.get(data["bars"], bar_id)
    if away and _only_one_in_use(data, bar):
        raise SwizzleError("last_bar")
    if away:
        data["guest_pages"].pop(bar_id, None)
    return records.changed(bar, {"away": away})


def first_in_use(data: Data) -> str:
    """There always is one."""
    return next(bar["id"] for bar in data["bars"].values() if not bar["away"])


def delete_bar(data: Data, bar_id: str) -> None:
    """Delete an empty bar. One bar always stays in use. What was made there remembers its name; a menu
    for it is then for any bar, and its guest page ends."""
    bar = records.get(data["bars"], bar_id)
    if _only_one_in_use(data, bar):
        raise SwizzleError("last_bar")
    if any(item["bar_id"] == bar_id for item in data["items"].values()):
        raise SwizzleError("bar_has_items")
    if any(batch["bar_id"] == bar_id and batch["left"] for batch in data["batches"].values()):
        raise SwizzleError("bar_has_items")
    for one in (*data["pours"].values(), *data["evenings"].values(), *data["plans"].values()):
        if one["bar_id"] == bar_id:
            one["bar_id"] = None
            one["gone"] = {**(one["gone"] or {}), "bar": bar["name"]}
    for one in (*data["menus"].values(), *data["blind_tests"].values(), *data["batches"].values()):
        if one["bar_id"] == bar_id:
            one["bar_id"] = None
    data["guest_pages"].pop(bar_id, None)
    del data["bars"][bar_id]


# --- Ingredients -----------------------------------------------------------


def ingredient(data: Data, ingredient_id: str) -> Record:
    """A built-in ingredient or one of the user's own."""
    return catalog.INGREDIENTS.get(ingredient_id) or records.get(data["ingredients"], ingredient_id)


def is_ingredient(data: Data, ingredient_id: str) -> bool:
    return ingredient_id in catalog.INGREDIENTS or ingredient_id in data["ingredients"]


def line_up(data: Data, ingredient_id: str | None) -> list[str]:
    """An ingredient and everything above it in the tree."""
    line: list[str] = []
    while ingredient_id is not None and ingredient_id not in line:
        line.append(ingredient_id)
        ingredient_id = ingredient(data, ingredient_id).get("parent_id")
    return line


def shared_picture(data: Data, ingredient_id: str) -> str | None:
    """The name of the picture that ships with Swizzle for it, where that is there (SPEC §4c)."""
    name = inherited(data, ingredient_id, "picture")
    return name if name in catalog.INGREDIENT_PICTURES else None


def inherited(data: Data, ingredient_id: str, key: str) -> Any:
    """What an ingredient says, or else the nearest one above it that does. None: nobody has said."""
    said = (ingredient(data, one).get(key) for one in line_up(data, ingredient_id))
    return next((value for value in said if value is not None), None)


def ways(data: Data, item: Record) -> list[str]:
    """How an item is served as it is: as it says itself, else as is usual for its style (SPEC §4a)."""
    return list(item["ways"] if item["ways"] is not None else inherited(data, item["ingredient_id"], "ways") or ())


def save_ingredient(data: Data, values: Record, ingredient_id: str | None, user_id: str | None) -> Record:
    """Make one of the user's own ingredients, or change it. One under another is of its kind."""
    own = data["ingredients"]
    current = records.get(own, ingredient_id) if ingredient_id is not None else {}
    merged = {**INGREDIENT_DEFAULTS, **{key: current[key] for key in INGREDIENT_DEFAULTS if key in current}, **values}
    if not merged["name"]:
        raise SwizzleError("name_missing")
    if merged["parent_id"] is not None:
        if ingredient_id is not None and ingredient_id in line_up(data, merged["parent_id"]):
            raise SwizzleError("under_itself")
        merged["kind"] = ingredient(data, merged["parent_id"])["kind"]
    elif merged["kind"] is None:
        raise SwizzleError("kind_missing")
    else:
        merged["flavoured"] = False  # there is nothing above it that it could be taken for
    _check_swaps(data, ingredient_id, merged["substitutes"])
    if ingredient_id is None:
        record = records.new(merged, user_id)
        own[record["id"]] = record
        return record
    records.changed(current, merged)
    # What is under it is of the same kind.
    for other in own.values():
        if other is not current and ingredient_id in line_up(data, other["id"]):
            other["kind"] = current["kind"]
    return current


def say(data: Data, ingredient_id: str, key: str, value: Any) -> Record:
    """What the user says of an ingredient, also a built-in one. None: as it was."""
    if (own := data["ingredients"].get(ingredient_id)) is not None:
        return records.changed(own, {key: value})
    records.get(catalog.INGREDIENTS, ingredient_id)
    overrides = data["ingredient_overrides"]
    kept = {k: v for k, v in {**overrides.get(ingredient_id, {}), key: value}.items() if v is not None and k != "id"}
    if kept:
        overrides[ingredient_id] = {"id": ingredient_id, **kept}
    else:
        overrides.pop(ingredient_id, None)
    return {"id": ingredient_id, key: value, **kept}


def set_glass(data: Data, ingredient_id: str, glass: str | None) -> Record:
    """What a style is served in (SPEC §4b). None: as built in, or as what is above it says."""
    return say(data, ingredient_id, "glass", glass)


def set_density(data: Data, ingredient_id: str, density: float | None) -> Record:
    """Grams per ml, for weighing (SPEC §6a). None: as built in, or as what is above it says."""
    return say(data, ingredient_id, "density", density)


def set_serving(data: Data, ingredient_id: str, serve_c: list[float] | None) -> Record:
    """How cold it is best served, from and to in °C (SPEC §6c). None: as built in, or as what is above it says."""
    return say(data, ingredient_id, "serve_c", serve_c)


def swaps_for(data: Data, ingredient_id: str) -> list[str]:
    """What the user lets stand in for an ingredient, the first choice first (SPEC §5, rule 5)."""
    said = data["ingredient_overrides"].get(ingredient_id) or data["ingredients"].get(ingredient_id) or {}
    return said.get("substitutes") or []


def _check_swaps(data: Data, ingredient_id: str | None, substitutes: list[str]) -> None:
    for one in substitutes:
        ingredient(data, one)
        if one == ingredient_id:
            raise SwizzleError("swap_itself")


def set_swaps(data: Data, ingredient_id: str, substitutes: list[str]) -> Record:
    """What may stand in for an ingredient, also a built-in one. It goes one way."""
    ingredient(data, ingredient_id)
    _check_swaps(data, ingredient_id, substitutes)
    wanted = list(dict.fromkeys(substitutes))
    return say(data, ingredient_id, "substitutes", wanted if ingredient_id in data["ingredients"] else wanted or None)


def recipe_lines(data: Data) -> Iterator[Record]:
    """Every line and garnish in the user's own versions."""
    for version in data["versions"].values():
        yield from version["lines"]
        yield from version["garnish"]


def homemade(data: Data, ingredient_id: str) -> Record | None:
    """How it is made at home: the household's own recipe, else the built-in one. It isn't passed down the tree."""
    said = data["ingredient_overrides"].get(ingredient_id, {}).get("homemade")
    return said or ingredient(data, ingredient_id).get("homemade")


def _homemade_lines(data: Data) -> Iterator[Record]:
    """Every line of how the household makes things itself."""
    for one in (*data["ingredients"].values(), *data["ingredient_overrides"].values()):
        yield from (one.get("homemade") or {}).get("lines", ())


def _poured_lines(data: Data) -> Iterator[Record]:
    """Every ingredient the log, the batches and the blind tests speak of: what was made another way, what is
    in the bottle, and what is gone from the bar."""
    for batch in data["batches"].values():
        yield from batch["lines"]
        yield from batch["garnish"]
    for pour in data["pours"].values():
        if changes := pour["changes"]:
            yield from changes["lines"]
            yield from changes["garnish"]
        if (pour["gone"] or {}).get("ingredient_id"):
            yield pour["gone"]
        yield from (pour["gone"] or {}).get("batch") or ()
    for test in data["blind_tests"].values():
        for number in test["numbers"]:
            if (number["gone"] or {}).get("ingredient_id"):
                yield number["gone"]


def delete_ingredient(data: Data, ingredient_id: str) -> None:
    """Delete one of the user's own ingredients that nothing uses."""
    records.get(data["ingredients"], ingredient_id)
    if any(i["ingredient_id"] == ingredient_id for i in data["items"].values()) or any(
        i["parent_id"] == ingredient_id for i in data["ingredients"].values()
    ) or any(line["ingredient_id"] == ingredient_id for line in (*recipe_lines(data), *_poured_lines(data), *_homemade_lines(data))):
        raise SwizzleError("ingredient_in_use")
    # What it stood in for has to do without.
    for other in [*data["ingredients"], *data["ingredient_overrides"]]:
        if ingredient_id in (swaps := swaps_for(data, other)):
            set_swaps(data, other, [one for one in swaps if one != ingredient_id])
    on_menus(data, "ingredient_id", ingredient_id, None)
    del data["ingredients"][ingredient_id]


# --- Items -----------------------------------------------------------------


def _check_item(data: Data, values: Record) -> None:
    if values.get("glass") == "other" and not values.get("glass_text"):
        raise SwizzleError("glass_missing")
    if values.get("bar_id") is not None:
        records.get(data["bars"], values["bar_id"])
    if "ingredient_id" in values:
        if values["ingredient_id"] is None:
            raise SwizzleError("not_found")
        ingredient(data, values["ingredient_id"])
    if values.get("location") is not None and not any(
        place["id"] == values["location"] for place in data["settings"]["locations"]
    ):
        raise SwizzleError("not_found")


def _agree(item: Record) -> Record:
    """Nothing left is out, and what is out has nothing left. Only a glass in the user's own words
    has words, and what is counted isn't measured too."""
    if item["glass"] != "other":
        item["glass_text"] = None
    if item["count"] is not None or not item["size_ml"]:
        item["remaining_ml"] = None
    elif item["remaining_ml"] is not None:
        item["remaining_ml"] = min(item["remaining_ml"], item["size_ml"])
    if item["count"] == 0 or item["remaining_ml"] == 0:
        item["status"] = "out"
    elif item["status"] == "out":
        for left in ("count", "remaining_ml"):
            if item[left] is not None:
                item[left] = 0
    return item


def _again(item: Record, values: Record) -> Record:
    """What follows when something that was out isn't any more: some again that isn't counted, and
    a full bottle where the amount is kept track of. And an amount means there is some."""
    if item["status"] == "out" and values.get("remaining_ml") and "status" not in values:
        values = {**values, "status": "have"}
    if values.get("status", "out") == "out" or item["status"] != "out":
        return values
    if item["count"] == 0 and "count" not in values:
        values = {**values, "count": None}
    if item["remaining_ml"] == 0 and "remaining_ml" not in values:
        values = {**values, "remaining_ml": values.get("size_ml") or item["size_ml"]}
    return values


def _same_text(one: str | None, other: str | None) -> bool:
    return (one or "").strip().casefold() == (other or "").strip().casefold()


def _remembered(data: Data, item: Record) -> Record | None:
    """What a bottle of the same brand and size weighed (SPEC §6a). Without a brand, nothing says it
    is the same bottle."""
    if not item["label"] or not item["size_ml"]:
        return None
    return next(
        (
            one
            for one in data["bottles"].values()
            if one["ingredient_id"] == item["ingredient_id"]
            and one["size_ml"] == item["size_ml"]
            and _same_text(one["label"], item["label"])
        ),
        None,
    )


def _remember(data: Data, item: Record) -> None:
    """Keep what this bottle weighs for the next one like it."""
    if not item["label"] or not item["size_ml"]:
        return
    weights = {key: item[key] for key in WEIGHTS}
    known = _remembered(data, item)
    if not any(weights.values()):
        if known is not None:
            del data["bottles"][known["id"]]
    elif known is not None:
        records.changed(known, weights)
    else:
        one = records.new({key: item[key] for key in ("ingredient_id", "label", "size_ml")} | weights, None)
        data["bottles"][one["id"]] = one


def _recalled(data: Data, item: Record) -> Record:
    known = _remembered(data, item)
    return {key: known[key] if known else None for key in WEIGHTS}


def resized(data: Data, item: Record, size_ml: float) -> Record:
    """The same thing in a bottle of another size, which weighs something else."""
    other = {**item, "size_ml": size_ml}
    return other | _recalled(data, other)


def _weighed(data: Data, item: Record, before: Record | None, values: Record) -> None:
    """Keep a bottle's weights right when what it is changes."""
    if any(key in values for key in WEIGHTS):
        _remember(data, item)
        return
    if before is not None and before["size_ml"] != item["size_ml"]:
        item.update({key: None for key in WEIGHTS})
    if item["empty_g"] is None and item["full_g"] is None:
        item.update(_recalled(data, item))
    elif before is not None and any(before[key] != item[key] for key in ("label", "ingredient_id")):
        _remember(data, item)


def _said_now() -> str:
    return datetime.now(UTC).isoformat()


def _stamp(item: Record, before: Record | None, values: Record) -> None:
    """Since when what is left is right (SPEC §6a): a pour made before that lowers nothing, and one
    that is taken back puts nothing back, since whoever looked has seen what it took."""
    if "amount_at" in values:
        return
    before = before or ITEM_DEFAULTS
    weighed_again = values.get("remaining_ml") is not None  # and found to be the same
    if weighed_again or any(item[key] != before[key] for key in ("count", "remaining_ml", "size_ml")):
        item["amount_at"] = _said_now()


def _kept_out(values: Record) -> Record:
    """What is kept out of drinks is served as it is, or it would be for nothing at all. So the one switch
    turns the other, either way."""
    if values.get("unmixed"):
        return {**values, "serve": True}
    return {**values, "unmixed": False} if values.get("serve") is False else values


def save_item(data: Data, values: Record, item_id: str | None, user_id: str | None) -> Record:
    """Put something in a bar, or change it. Only the fields sent are changed."""
    values = _kept_out(values)
    if item_id is not None:
        item = records.get(data["items"], item_id)
        _check_item(data, values)
        before = dict(item)
        if any(values.get(day) and values[day] != item[day] for day in ("bought_on", "opened_on")):
            values = {"not_first": False, **values}
        _agree(records.changed(item, _again(item, values)))
        _weighed(data, item, before, values)
        _stamp(item, before, values)
        return item
    values = {**ITEM_DEFAULTS, **values}
    values["photo_ids"] = list(values["photo_ids"])
    _check_item(data, values)
    item = _agree(records.new(values, user_id))
    _weighed(data, item, None, {key: values[key] for key in WEIGHTS if values[key] is not None})
    _stamp(item, None, {key: value for key, value in values.items() if value is not None})
    data["items"][item["id"]] = item
    return item


def add_item(data: Data, values: Record, user_id: str | None, today: date | None = None) -> Record:
    """A new item. Whether it starts out served as it is comes from the tree, else its kind (SPEC §4a).
    What keeps from the day it is bought was bought `today`, unless that is said (SPEC §6b)."""
    if today and values.get("ingredient_id") is not None and "bought_on" not in values and values.get("status") != "out":
        if fresh.counts_from(data, values["ingredient_id"]) == fresh.BOUGHT:
            values = {**values, "bought_on": today.isoformat()}
    if "serve" not in values and values.get("ingredient_id") is not None:
        serve = inherited(data, values["ingredient_id"], "serve")
        if serve is None:
            serve = ingredient(data, values["ingredient_id"])["kind"] in catalog.SERVED_AS_IS
        values = {**values, "serve": serve}
    return save_item(data, values, None, user_id)


def set_status(data: Data, item_id: str, status: str, today: date) -> Record:
    """One tap in the Bar. Having it again after it ran out means it was bought today."""
    item = records.get(data["items"], item_id)
    values: Record = {"status": status}
    if item["status"] == "out" and status != "out":
        values |= {"bought_on": today.isoformat(), "opened_on": None, "best_before": None, "not_first": False, "homemade": False}
    return save_item(data, values, item_id, None)


def buy(data: Data, item_id: str, today: date) -> Record:
    """It was bought again. Beside a measured bottle that still has some in it, the new one is a spare: what is
    left in the open one is no more than it was."""
    item = records.get(data["items"], item_id)
    if item["status"] != "out" and item["remaining_ml"]:
        return save_item(data, {"status": "have", "spares": item["spares"] + 1}, item_id, None)
    return set_status(data, item_id, "have", today)


def open_spare(data: Data, item_id: str, today: date) -> Record:
    """The bottle in use is finished; the next one is opened."""
    item = records.get(data["items"], item_id)
    if item["spares"] < 1:
        raise SwizzleError("no_spares")
    values = {"spares": item["spares"] - 1, "status": "have", "opened_on": today.isoformat(), "not_first": False, "homemade": False}
    if item["remaining_ml"] is not None:
        values |= {"remaining_ml": item["size_ml"], "amount_at": _said_now()}
    return records.changed(item, values)


def delete_item(data: Data, item_id: str) -> None:
    """Take an item away altogether, unlike one that is merely out."""
    records.get(data["items"], item_id)
    _replace_item(data, item_id, None)


def on_menus(data: Data, key: str, old: str, new: str | None) -> None:
    """Put another version or item in the place of one that goes, on every menu that has it, and in what an
    evening serves or one that is prepared. Without another, or with one that is there already, it is simply
    taken off."""
    lists = [(one, "entries") for name in ("menus", "plans") for one in data[name].values()]
    lists += [(one, "serves") for one in data["evenings"].values()]
    for record, name in lists:
        if not any(one[key] == old for one in record[name]):
            continue
        there = any(one[key] == new for one in record[name])
        record[name] = [
            {**one, key: new} if one[key] == old else one
            for one in record[name]
            if one[key] != old or (new is not None and not there)
        ]


def in_blind_tests(data: Data, key: str, old: str, new: str | None, gone: Record) -> None:
    """The same for the blind tests, where a number keeps the name of what it was (SPEC §7c)."""
    for test in data["blind_tests"].values():
        for number in test["numbers"]:
            if number[key] == old:
                number[key] = new
                if new is None:
                    number["gone"] = {**(number["gone"] or {}), **gone}


def _replace_item(data: Data, item_id: str, by: str | None) -> None:
    """Take an item away. Recipes that ask for that very bottle ask for `by`, or for any. The log
    speaks of `by`, or remembers what it was."""
    for line in (*recipe_lines(data), *_poured_lines(data)):
        if line.get("item_id") == item_id:
            line["item_id"] = by
    on_menus(data, "item_id", item_id, by)
    if by is not None:
        for to in data["tag_links"].values():
            if to["id"] == item_id:
                to["id"] = by
        for entry in data["list_entries"].values():
            entry["item_ids"] = list(dict.fromkeys(by if one == item_id else one for one in entry["item_ids"]))
            entry["had"] = list(dict.fromkeys(by if one == item_id else one for one in entry["had"]))
    gone = data["items"].pop(item_id)
    in_blind_tests(data, "item_id", item_id, by, {key: gone[key] for key in SAME_THING})
    for pour in data["pours"].values():
        if pour["item_id"] == item_id:
            pour["item_id"] = by
            if by is None:
                pour["gone"] = {**(pour["gone"] or {}), **{key: gone[key] for key in SAME_THING}}
    for one in (*data["pours"].values(), *data["batches"].values()):
        if by is None:
            one["items_used"] = [used for used in one["items_used"] if used["item_id"] != item_id]
        for used in one["items_used"]:
            if used["item_id"] == item_id:
                used["item_id"] = by


def thing(item: Record) -> tuple[Any, ...]:
    """What makes two items the same thing at two bars, to compare."""
    return tuple(v.strip().casefold() if isinstance(v := item[f], str) else v for f in SAME_THING)


def is_open(item: Record) -> bool:
    """Whether the bottle in use has been opened, as far as anyone has said."""
    begun = item["remaining_ml"] is not None and item["remaining_ml"] < item["size_ml"]
    return item["opened_on"] is not None or item["status"] == "low" or begun


def _fits_with(item: Record, other: Record) -> bool:
    """The same thing, as far as anyone has said in the same size."""
    sizes = {item["size_ml"], other["size_ml"]} - {None}
    return thing(item) == thing(other) and len(sizes) < 2


def _arrive(there: Record, moved: Record) -> None:
    """Add what is moved to the same thing at the other bar."""
    if there["status"] == "out":
        values = {f: moved[f] for f in CONTENTS}
        records.changed(there, values | {"spares": there["spares"] + moved["spares"]})
    elif there["count"] is not None and moved["count"] is not None:
        count = {"count": there["count"] + moved["count"], "amount_at": _said_now()}
        records.changed(there, {**count, "spares": there["spares"] + moved["spares"]})
    elif there["count"] is not None or moved["count"] is not None:
        # One of them isn't counted, so together they aren't either.
        records.changed(there, {"count": None, "spares": there["spares"] + moved["spares"]})
    else:
        bottle = 0 if moved["status"] == "out" else 1
        records.changed(there, {"spares": there["spares"] + moved["spares"] + bottle})
    # What one of them knows of the bottle, both do now.
    there.update({f: moved[f] for f in ("size_ml", *WEIGHTS) if there[f] is None})
    there["photo_ids"] = list(dict.fromkeys([*there["photo_ids"], *moved["photo_ids"]]))


def move_item(
    data: Data, item_id: str, bar_id: str | None, quantity: int | None, user_id: str | None
) -> Record:
    """Move an item to another bar, or share it; or only some of it (SPEC §4, Item).

    `quantity` is how many of its `count`, or of its `spares` when it isn't counted.
    Returns the item at the other bar.
    """
    items = data["items"]
    item = records.get(items, item_id)
    if bar_id is not None:
        records.get(data["bars"], bar_id)
    if item["bar_id"] == bar_id:
        raise SwizzleError("same_bar")
    there = next(
        (i for i in items.values() if i["bar_id"] == bar_id and _fits_with(i, item)), None
    )
    counted = item["count"] is not None
    if quantity is not None:
        if not 1 <= quantity <= (item["count"] if counted else item["spares"]):
            raise SwizzleError("bad_quantity")
        if counted and quantity == item["count"] and not item["spares"]:
            quantity = None  # all of it

    if quantity is None:
        # Two open bottles stay two items: a spare is an unopened one.
        if there is None or (there["status"] != "out" and not counted and is_open(item)):
            # A place is within a bar, so it stays behind.
            return records.changed(item, {"bar_id": bar_id, "location": None})
        _arrive(there, item)
        if not there["notes"]:
            there["notes"] = item["notes"]
        there["off_menu"] = there["off_menu"] or item["off_menu"]
        if item["unmixed"]:
            there.update(_kept_out({"unmixed": True}))
        if there["ways"] is None:
            there["ways"] = item["ways"]
        _replace_item(data, item_id, there["id"])
        return there

    part = {**ITEM_DEFAULTS, **{f: item[f] for f in IDENTITY}, "bar_id": bar_id}
    part |= {"count": quantity, "amount_at": _said_now()} if counted else {"spares": quantity - 1}
    if item["remaining_ml"] is not None:
        part |= {"remaining_ml": item["size_ml"], "amount_at": _said_now()}  # a spare is full
    left = {"count": item["count"] - quantity} if counted else {"spares": item["spares"] - quantity}
    _agree(records.changed(item, left | {"amount_at": _said_now()} if counted else left))
    if there is None:
        return save_item(data, part, None, user_id)
    _arrive(there, part)
    return there


# --- Places in a bar -------------------------------------------------------


def save_locations(data: Data, places: list[Record]) -> list[Record]:
    """The household's short list of places. One taken off the list is taken off its items
    and batches. A place keeps its sensor unless another one, or none, is sent along."""
    known = {place["id"]: place for place in data["settings"]["locations"]}
    if any(place.get("id") is not None and place["id"] not in known for place in places):
        raise SwizzleError("not_found")
    if any(not place["name"] for place in places):
        raise SwizzleError("name_missing")
    saved = [
        {
            "id": place.get("id") or uuid4().hex,
            "name": place["name"],
            "sensor": place.get("sensor", known.get(place.get("id"), {}).get("sensor")),
        }
        for place in places
    ]
    kept = {place["id"] for place in saved}
    if len(kept) != len(saved):
        raise SwizzleError("not_found")
    for one in (*data["items"].values(), *data["batches"].values()):
        if one["location"] is not None and one["location"] not in kept:
            records.changed(one, {"location": None})
    data["settings"]["locations"] = saved
    return saved
