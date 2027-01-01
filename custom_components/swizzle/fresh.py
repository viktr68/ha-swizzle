"""How long things keep, and what is past its best (SPEC §6b).

Like `bars.py`: plain functions on the store's data. A hint and nothing more: what is past its best
still counts as on hand (SPEC §5).
"""

from __future__ import annotations

from datetime import date, timedelta

from . import bars, catalog, records
from .messages import SwizzleError
from .records import Data, Record

PAST = "past"
CLOSE = "close"

# What the days are counted from.
OPENED = "opened"  # or made at home
BOUGHT = "bought"
_DAY_OF = {OPENED: "opened_on", BOUGHT: "bought_on"}
BEST_BEFORE = "best_before"

SOON = 14  # days: how early something can be close to past its best


def days(data: Data, ingredient_id: str) -> int | None:
    """How long something keeps: what the user said or what is built in, as near in the tree as can
    be, else what is usual for its kind. None: it keeps, or nobody has said."""
    for one in bars.line_up(data, ingredient_id):
        said = data["ingredient_overrides"].get(one, {}).get("fresh_days")
        if said is None:
            said = bars.ingredient(data, one).get("fresh_days")
        if said is not None:
            return said or None
    return catalog.LISTS["kind_fresh_days"].get(bars.ingredient(data, ingredient_id)["kind"])


def homemade_days(data: Data, ingredient_id: str) -> int | None:
    """The same for what was made at home (SPEC §6d): the household's own recipe goes first, then what it said of the
    ingredient, then the built-in recipe."""
    said = data["ingredient_overrides"].get(ingredient_id, {})
    recipe = bars.homemade(data, ingredient_id)
    ours = ingredient_id in data["ingredients"] or said.get("homemade") is not None
    if recipe is None or recipe["fresh_days"] is None or (not ours and said.get("fresh_days") is not None):
        return days(data, ingredient_id)
    return recipe["fresh_days"] or None


def _window(data: Data, item: Record) -> tuple[int | None, str]:
    """How long what is in an item keeps, and from which day that counts."""
    if item["homemade"]:
        return homemade_days(data, item["ingredient_id"]), OPENED
    return days(data, item["ingredient_id"]), counts_from(data, item["ingredient_id"])


def counts_from(data: Data, ingredient_id: str) -> str:
    """Whether the days count from when it was opened or from when it was bought."""
    kind = bars.ingredient(data, ingredient_id)["kind"]
    return bars.inherited(data, ingredient_id, "fresh_from") or catalog.LISTS["kind_fresh_from"].get(kind, OPENED)


def of(data: Data, item: Record, today: date) -> Record | None:
    """What there is to say about an item's freshness; None when nothing about it has a date.

    - `days` and `from`: its window.
    - `until`: its last good day, when that can be said, and `why` that is: the day it was `opened` or
      `bought`, or its `best_before`.
    - `state`: "past", "close" or None.
    """
    window, start = _window(data, item)
    if window is None and item["best_before"] is None:
        return None
    since = item[_DAY_OF[start]] if window else None
    ends: list[tuple[date, str]] = []
    if window and since:
        ends.append((date.fromisoformat(since) + timedelta(days=window), start))
    if item["best_before"]:
        ends.append((date.fromisoformat(item["best_before"]), BEST_BEFORE))
    said: Record = {"days": window, "from": start, "until": None, "why": None, "state": None}
    if not ends:
        return said
    until, why = min(ends)
    left = (until - today).days
    soon = SOON if window is None else max(1, min(SOON, window // 3))
    # What is marked out has nothing left to go bad; a spare is not opened yet.
    if item["status"] != "out":
        said["state"] = PAST if left < 0 else CLOSE if left <= soon else None
    return {**said, "until": until.isoformat(), "why": why}


def everything(data: Data, today: date) -> dict[str, Record]:
    """The same for every item that has something to say, also at a bar that is put away."""
    return {item["id"]: said for item in data["items"].values() if (said := of(data, item, today))}


def begin(data: Data, item_id: str, today: date) -> Record:
    """One tap: opened today, or bought today (SPEC §6b).

    When there was a day already this is about a new one: the next spare if there is one, else one
    that was bought since, and what was printed on the last one is forgotten.
    """
    item = records.get(data["items"], item_id)
    start = _window(data, item)[1]
    known = item[_DAY_OF[start]] is not None
    if start == OPENED and item["spares"] and (known or item["status"] == "out"):
        return bars.open_spare(data, item_id, today)
    values: Record = {_DAY_OF[start]: today.isoformat(), "status": "have", "not_first": False}
    if known or start == BOUGHT or item["status"] == "out":
        values["best_before"] = None
        if item["remaining_ml"] is not None:
            values["remaining_ml"] = item["size_ml"]
    elif item["status"] == "low":
        values["status"] = "low"  # it was open all along, and nobody had said so
    return bars.save_item(data, values, item_id, None)


def set_days(data: Data, ingredient_id: str, keeps: int | None) -> Record:
    """How many days it keeps, also a built-in one. 0: it just keeps. None: as built in."""
    if keeps is not None and keeps < 0:
        raise SwizzleError("not_found")
    return bars.say(data, ingredient_id, "fresh_days", keeps)
