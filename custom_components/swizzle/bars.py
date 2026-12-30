"""Bars, the items in them, and the user's own ingredients (SPEC §4, §6).

Plain functions on the store's data, with nothing of Home Assistant in them. They
raise `SwizzleError` before they change anything, so a refused change leaves no trace.
"""

from __future__ import annotations

from collections.abc import Iterator
from datetime import date
from typing import Any
from uuid import uuid4

from . import catalog, records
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
    "bought_on": None,
    "opened_on": None,
    "best_before": None,
    "location": None,
    "serve": False,
    "glass": None,  # as its style says (SPEC §4b)
    "glass_text": None,
    "notes": None,
}
# What makes two items the same thing at two bars (SPEC §4, Item: moving).
SAME_THING = ("ingredient_id", "label", "producer", "vintage")
# What part of an item takes along to a bar that doesn't have it yet.
IDENTITY = (*SAME_THING, "abv", "serve", "glass", "glass_text", "bought_on", "best_before")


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
        data["settings"]["locations"] = [{"id": uuid4().hex, "name": n} for n in names["locations"]]
        added = True
    return added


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
    """Put a bar away for a while, or bring it back. One bar always stays in use."""
    bar = records.get(data["bars"], bar_id)
    if away and _only_one_in_use(data, bar):
        raise SwizzleError("last_bar")
    return records.changed(bar, {"away": away})


def delete_bar(data: Data, bar_id: str) -> None:
    """Delete an empty bar. One bar always stays in use."""
    bar = records.get(data["bars"], bar_id)
    if _only_one_in_use(data, bar):
        raise SwizzleError("last_bar")
    if any(item["bar_id"] == bar_id for item in data["items"].values()):
        raise SwizzleError("bar_has_items")
    del data["bars"][bar_id]


# --- Ingredients -----------------------------------------------------------


def ingredient(data: Data, ingredient_id: str) -> Record:
    """A built-in ingredient or one of the user's own."""
    return catalog.INGREDIENTS.get(ingredient_id) or records.get(data["ingredients"], ingredient_id)


def _line_up(data: Data, ingredient_id: str | None) -> list[str]:
    """An ingredient and everything above it in the tree."""
    line: list[str] = []
    while ingredient_id is not None and ingredient_id not in line:
        line.append(ingredient_id)
        ingredient_id = ingredient(data, ingredient_id).get("parent_id")
    return line


def inherited(data: Data, ingredient_id: str, key: str) -> Any:
    """What an ingredient says, or else the nearest one above it that does. None: nobody has said."""
    said = (ingredient(data, one).get(key) for one in _line_up(data, ingredient_id))
    return next((value for value in said if value is not None), None)


def save_ingredient(data: Data, values: Record, ingredient_id: str | None, user_id: str | None) -> Record:
    """Make one of the user's own ingredients, or change it. One under another is of its kind."""
    own = data["ingredients"]
    current = records.get(own, ingredient_id) if ingredient_id is not None else {}
    merged = {"name": None, "parent_id": None, "kind": None, "abv": None, "glass": None} | {
        key: current[key] for key in ("name", "parent_id", "kind", "abv", "glass") if key in current
    }
    merged |= values
    if not merged["name"]:
        raise SwizzleError("name_missing")
    if merged["parent_id"] is not None:
        if ingredient_id is not None and ingredient_id in _line_up(data, merged["parent_id"]):
            raise SwizzleError("under_itself")
        merged["kind"] = ingredient(data, merged["parent_id"])["kind"]
    elif merged["kind"] is None:
        raise SwizzleError("kind_missing")
    if ingredient_id is None:
        record = records.new(merged, user_id)
        own[record["id"]] = record
        return record
    records.changed(current, merged)
    # What is under it is of the same kind.
    for other in own.values():
        if other is not current and ingredient_id in _line_up(data, other["id"]):
            other["kind"] = current["kind"]
    return current


def set_glass(data: Data, ingredient_id: str, glass: str | None) -> Record:
    """What a style is served in (SPEC §4b). None: as built in, or as what is above it says."""
    if (own := data["ingredients"].get(ingredient_id)) is not None:
        return records.changed(own, {"glass": glass})
    records.get(catalog.INGREDIENTS, ingredient_id)
    overrides = data["ingredient_overrides"]
    if glass is None:
        overrides.pop(ingredient_id, None)
        return {"id": ingredient_id, "glass": None}
    overrides[ingredient_id] = {"id": ingredient_id, "glass": glass}
    return overrides[ingredient_id]


def recipe_lines(data: Data) -> Iterator[Record]:
    """Every line and garnish in the user's own versions."""
    for version in data["versions"].values():
        yield from version["lines"]
        yield from version["garnish"]


def delete_ingredient(data: Data, ingredient_id: str) -> None:
    """Delete one of the user's own ingredients that nothing uses."""
    records.get(data["ingredients"], ingredient_id)
    if any(i["ingredient_id"] == ingredient_id for i in data["items"].values()) or any(
        i["parent_id"] == ingredient_id for i in data["ingredients"].values()
    ) or any(line["ingredient_id"] == ingredient_id for line in recipe_lines(data)):
        raise SwizzleError("ingredient_in_use")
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
    """Nothing left to count is out, and what is out has nothing left to count. Only a glass in
    the user's own words has words."""
    if item["glass"] != "other":
        item["glass_text"] = None
    if item["count"] == 0:
        item["status"] = "out"
    elif item["status"] == "out" and item["count"] is not None:
        item["count"] = 0
    return item


def save_item(data: Data, values: Record, item_id: str | None, user_id: str | None) -> Record:
    """Put something in a bar, or change it. Only the fields sent are changed."""
    if item_id is not None:
        item = records.get(data["items"], item_id)
        _check_item(data, values)
        if item["count"] == 0 and values.get("status", "out") != "out" and "count" not in values:
            values = {**values, "count": None}  # some again, not counted
        return _agree(records.changed(item, values))
    values = {**ITEM_DEFAULTS, **values}
    _check_item(data, values)
    item = _agree(records.new(values, user_id))
    data["items"][item["id"]] = item
    return item


def add_item(data: Data, values: Record, user_id: str | None) -> Record:
    """A new item. Whether it starts out served as it is comes from the tree, else its kind (SPEC §4a)."""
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
        values |= {"bought_on": today.isoformat(), "opened_on": None, "best_before": None}
    return save_item(data, values, item_id, None)


def open_spare(data: Data, item_id: str, today: date) -> Record:
    """The bottle in use is finished; the next one is opened."""
    item = records.get(data["items"], item_id)
    if item["spares"] < 1:
        raise SwizzleError("no_spares")
    return records.changed(item, {"spares": item["spares"] - 1, "status": "have", "opened_on": today.isoformat()})


def delete_item(data: Data, item_id: str) -> None:
    """Take an item away altogether, unlike one that is merely out."""
    records.get(data["items"], item_id)
    _replace_item(data, item_id, None)


def _replace_item(data: Data, item_id: str, by: str | None) -> None:
    """Take an item away. Recipes that ask for that very bottle ask for `by`, or for any."""
    for line in recipe_lines(data):
        if line["item_id"] == item_id:
            line["item_id"] = by
    del data["items"][item_id]


def _same_thing(a: Record, b: Record) -> bool:
    def key(item: Record) -> list[Any]:
        return [v.strip().casefold() if isinstance(v := item[f], str) else v for f in SAME_THING]

    return key(a) == key(b)


def _is_open(item: Record) -> bool:
    return item["opened_on"] is not None or item["status"] == "low"


def _arrive(there: Record, moved: Record) -> None:
    """Add what is moved to the same thing at the other bar."""
    if there["status"] == "out":
        values = {f: moved[f] for f in ("status", "count", "bought_on", "opened_on", "best_before")}
        records.changed(there, values | {"spares": there["spares"] + moved["spares"]})
    elif there["count"] is not None and moved["count"] is not None:
        records.changed(there, {"count": there["count"] + moved["count"], "spares": there["spares"] + moved["spares"]})
    elif there["count"] is not None or moved["count"] is not None:
        # One of them isn't counted, so together they aren't either.
        records.changed(there, {"count": None, "spares": there["spares"] + moved["spares"]})
    else:
        bottle = 0 if moved["status"] == "out" else 1
        records.changed(there, {"spares": there["spares"] + moved["spares"] + bottle})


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
        (i for i in items.values() if i["bar_id"] == bar_id and _same_thing(i, item)), None
    )
    counted = item["count"] is not None
    if quantity is not None:
        if not 1 <= quantity <= (item["count"] if counted else item["spares"]):
            raise SwizzleError("bad_quantity")
        if counted and quantity == item["count"] and not item["spares"]:
            quantity = None  # all of it

    if quantity is None:
        # Two open bottles stay two items: a spare is an unopened one.
        if there is None or (there["status"] != "out" and not counted and _is_open(item)):
            # A place is within a bar, so it stays behind.
            return records.changed(item, {"bar_id": bar_id, "location": None})
        _arrive(there, item)
        if not there["notes"]:
            there["notes"] = item["notes"]
        _replace_item(data, item_id, there["id"])
        return there

    part = {**ITEM_DEFAULTS, **{f: item[f] for f in IDENTITY}, "bar_id": bar_id}
    part |= {"count": quantity} if counted else {"spares": quantity - 1}
    left = {"count": item["count"] - quantity} if counted else {"spares": item["spares"] - quantity}
    _agree(records.changed(item, left))
    if there is None:
        return save_item(data, part, None, user_id)
    _arrive(there, part)
    return there


# --- Places in a bar -------------------------------------------------------


def save_locations(data: Data, places: list[Record]) -> list[Record]:
    """The household's short list of places. One taken off the list is taken off its items."""
    known = {place["id"] for place in data["settings"]["locations"]}
    if any(place.get("id") is not None and place["id"] not in known for place in places):
        raise SwizzleError("not_found")
    if any(not place["name"] for place in places):
        raise SwizzleError("name_missing")
    saved = [{"id": place.get("id") or uuid4().hex, "name": place["name"]} for place in places]
    kept = {place["id"] for place in saved}
    if len(kept) != len(saved):
        raise SwizzleError("not_found")
    for item in data["items"].values():
        if item["location"] is not None and item["location"] not in kept:
            records.changed(item, {"location": None})
    data["settings"]["locations"] = saved
    return saved
