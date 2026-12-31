"""Evenings that are prepared (SPEC §7e): when, for how many, and what will be served.

Like `bars.py`: plain functions on the store's data. A prepared evening is a record of its own, so whatever
asks about evenings never meets one that hasn't begun. What to buy for it is planning.py's to say.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any

from . import bars, catalog, evenings, matching, menus, records
from .messages import SwizzleError
from .records import Data, Record

MOST_GUESTS = 200
MOST_OF_ONE = 1000

PLAN_DEFAULTS: Record = {
    "name": None,  # none: its date
    "bar_id": None,
    "starts_at": None,
    "guests": 6,
    "entries": [],
    "notes": None,
    "gone": None,  # the name of its bar, when that is deleted
}
# What an entry has besides the ids of a menu's: how many (none: one for each guest), and whether guests see it.
ENTRY_DEFAULTS: Record = {"count": None, "on_menu": True}
_KINDS = catalog.SERVED_AS_IS


def can_be_served(data: Data, ingredient_id: str) -> bool:
    """Whether something is a kind of beer, wine or soft drink: what starts out served as it is (SPEC §4a)."""
    serve = bars.inherited(data, ingredient_id, "serve")
    return bars.ingredient(data, ingredient_id)["kind"] in _KINDS if serve is None else serve


def _checked(data: Data, raw: Record) -> Record:
    kind = raw.get("ingredient_id")
    if kind is not None and kind not in menus.ALWAYS and sum(raw.get(key) is not None for key in menus.KEYS) == 1:
        if not can_be_served(data, kind):
            raise SwizzleError("not_found")
        entry = menus.entry("ingredient_id", kind)
    else:
        entry = menus.checked(data, raw)
    return {**entry, **{key: raw.get(key, value) for key, value in ENTRY_DEFAULTS.items()}}


def _ids(entry: Record) -> tuple[Any, ...]:
    return tuple(entry[key] for key in menus.KEYS)


def save(data: Data, values: Record, plan_id: str | None, user_id: str | None) -> Record:
    """Prepare an evening, or change one. Only the fields sent are changed."""
    if values.get("bar_id") is not None:
        records.get(data["bars"], values["bar_id"])
    if "entries" in values:
        kept: dict[tuple[Any, ...], Record] = {}
        for one in values["entries"]:
            entry = _checked(data, one)
            kept.setdefault(_ids(entry), entry)
        values = {**values, "entries": list(kept.values())}
    if plan_id is None:
        if values.get("bar_id") is None or values.get("starts_at") is None:
            raise SwizzleError("not_found")
        plan = records.new({**PLAN_DEFAULTS, "entries": [], **values}, user_id)
        data["plans"][plan["id"]] = plan
        return plan
    plan = records.get(data["plans"], plan_id)
    if values.get("bar_id") is not None:
        values = {**values, "gone": None}
    return records.changed(plan, values)


def delete(data: Data, plan_id: str) -> None:
    records.get(data["plans"], plan_id)
    del data["plans"][plan_id]


def wanted(plan: Record) -> tuple[list[tuple[str, int]], list[tuple[str, str, int]]]:
    """What planning.plan asks for: the drinks, and what is served as it is."""
    drinks, served = [], []
    for one in plan["entries"]:
        if not (count := plan["guests"] if one["count"] is None else one["count"]):
            continue
        if one["version_id"] is not None:
            drinks.append((one["version_id"], count))
        else:
            key = "item_id" if one["item_id"] is not None else "ingredient_id"
            served.append((key, one[key], count))
    return drinks, served


# --- Starting it -------------------------------------------------------------


def _in_the_bar(data: Data, ingredient_id: str, bar_id: str) -> list[Record]:
    """What a bar has of a kind of beer, wine or soft drink, as entries of a menu."""
    if ingredient_id in menus.ALWAYS:
        return [menus.entry("ingredient_id", ingredient_id)]
    return [
        menus.entry("item_id", one["id"])
        for one in data["items"].values()
        if one["serve"]
        and one["bar_id"] in (bar_id, None)
        and matching.on_hand(one)
        and ingredient_id in bars.line_up(data, one["ingredient_id"])
    ]


def start(data: Data, plan_id: str, name: str | None, user_id: str | None, now: datetime) -> Record:
    """It begins now: an ordinary evening with its menu, in the place of the prepared one. `name` is what to call
    the menu when the evening has no name. When it can't begin, nothing changes."""
    plan = records.get(data["plans"], plan_id)
    on_menu: list[Record] = []
    serves: list[Record] = []
    for one in plan["entries"]:
        entry = {key: one[key] for key in menus.KEYS}
        found = [entry] if one["ingredient_id"] is None else _in_the_bar(data, one["ingredient_id"], plan["bar_id"])
        for some in found or [entry]:
            into = on_menu if one["on_menu"] and found else serves
            if some not in into:
                into.append(some)
    values = {**{key: plan[key] for key in ("name", "bar_id", "notes")}, "serves": [one for one in serves if one not in on_menu]}
    evening = evenings.save(data, values, None, user_id, now)
    if on_menu:
        same = (one for one in data["menus"].values() if one["entries"] == on_menu and one["bar_id"] in (None, plan["bar_id"]))
        menu = next(same, None) or menus.save(
            data, {"name": plan["name"] or name or plan["starts_at"][:10], "entries": on_menu, "bar_id": plan["bar_id"]}, None, user_id
        )
        evening["menu_id"] = menu["id"]
    del data["plans"][plan_id]
    return evening
