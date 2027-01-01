"""Syrups, cordials and infusions the household makes itself (SPEC §6d).

Like `bars.py`: plain functions on the store's data. A recipe is a field of its ingredient: built in, or the
household's own in its place. It says nothing about what counts as on hand (SPEC §5): only a bottle that was made
does, like any other.
"""

from __future__ import annotations

from datetime import datetime

from . import amounts, bars, catalog, pours, records
from .messages import SwizzleError
from .records import Data, Record

# Sugar, fruit and nuts are weighed. A drink has no grams.
GRAMS = "g"
UNITS = (*(one for one in catalog.LISTS["units"] if one not in catalog.NO_AMOUNT), GRAMS)
MOST_LINES = 30
MOST_STEPS = 30
# What the household's own recipe says. Its steps are text; the built-in ones have keys.
DEFAULTS: Record = {"lines": [], "makes_ml": None, "fresh_days": None, "steps": []}


def save(data: Data, ingredient_id: str, recipe: Record | None) -> Record:
    """Write how something is made at home. None: as built in, or not at all."""
    bars.ingredient(data, ingredient_id)
    if recipe is not None:
        recipe = {**DEFAULTS, **recipe}
        if not recipe["lines"]:
            raise SwizzleError("homemade_nothing")
        for line in recipe["lines"]:
            bars.ingredient(data, line["ingredient_id"])
            if line["ingredient_id"] == ingredient_id:
                raise SwizzleError("homemade_itself")
    return bars.say(data, ingredient_id, "homemade", recipe)


def make(
    data: Data, ingredient_id: str, bar_id: str | None, ml: float, times: float, item_id: str | None,
    user_id: str | None, now: datetime,
) -> tuple[Record, Record]:  # fmt: skip
    """Made today: what went in is taken from the bar once, and the bottle holds that much. `item_id`: the bottle it
    goes in; none: a new one, at the bar or shared. Returns it, and what `undo` needs."""
    recipe = bars.homemade(data, ingredient_id)
    if recipe is None:
        raise SwizzleError("homemade_nothing")
    before = None
    if item_id is not None:
        item = records.get(data["items"], item_id)
        # Another thing; or unopened bottles beside it, which are as they were bought.
        if item["ingredient_id"] != ingredient_id or item["spares"]:
            raise SwizzleError("not_found")
        before, bar_id = {**item, "photo_ids": list(item["photo_ids"])}, item["bar_id"]
    elif bar_id is not None:
        records.get(data["bars"], bar_id)
    used = _take(data, recipe, bar_id or bars.first_in_use(data), times, now)
    values: Record = {
        **{"status": "have", "count": None, "bought_on": None, "best_before": None, "not_first": False},
        **{"opened_on": now.date().isoformat(), "homemade": True},
    }
    if bars.ingredient(data, ingredient_id)["kind"] in amounts.MEASURED:
        values |= {"size_ml": ml, "remaining_ml": ml}
    if item_id is not None:
        made = bars.save_item(data, values, item_id, user_id)
    else:
        made = bars.add_item(data, {**values, "ingredient_id": ingredient_id, "bar_id": bar_id, "serve": False}, user_id)
    return made, {"item_id": made["id"], "before": before, "items_used": used}


def _take(data: Data, recipe: Record, bar_id: str, times: float, now: datetime) -> list[Record]:
    """Lower what went in, where that is kept track of."""
    lines = [
        {**catalog.LINE_DEFAULTS, **line, "amount": line["amount"] and line["amount"] * times} for line in recipe["lines"]
    ]
    return pours.take_lines(data, lines, bar_id, now)


def undo(data: Data, done: Record) -> None:
    """It wasn't made after all: the bottle is as it was, or gone when it was a new one, and what went in is back."""
    pours.give_back(data, done)
    if done["item_id"] not in data["items"]:
        return
    if done["before"] is None:
        bars.delete_item(data, done["item_id"])
    else:
        data["items"][done["item_id"]] = done["before"]
