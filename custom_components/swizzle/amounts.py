"""How much is left in a bottle, and what a recipe takes of it (SPEC §6a).

Like `bars.py`: plain functions on the store's data. Amounts are in ml and weights in grams;
what the household reads them in is the panel's business.
"""

from __future__ import annotations

from typing import Any

from . import bars, catalog, records
from .messages import SwizzleError
from .records import Data, Record

# What can be poured by the ml. Bitters are have / low / out only (SPEC §6).
MEASURED = frozenset({"spirit", "liqueur", "fortified_wine", "wine", "beer_cider", "syrup", "juice", "mixer"})

# What a unit in a recipe is in ml, for the amounts only: a recipe itself is never converted (SPEC §9).
ML = {"ml": 1, "cl": 10, "oz": 30, "dash": 1, "drop": 0.05, "barspoon": 5, "tsp": 5, "tbsp": 15, "rinse": 2}
TOP_UP = "top_up"
TOP_UP_ML = 60  # nobody measures a top up; this is about what one takes

EXACT = 0.05  # ml; less than this is no difference

# What a weight can be (grams).
SLACK = 5  # what a scale, a drop on the outside or a paper label may be off by
SLACK_LEARNED = 0.03  # of what a full bottle holds, when the empty weight was worked out by density
DENSITIES = (0.75, 1.5)  # grams per ml that something at a bar can have
HEAVIEST = (500, 2)  # an empty bottle is under 500 g and 2 g for every ml it holds


def of(data: Data, item: Record) -> str:
    """The kind of what is in an item."""
    return bars.ingredient(data, item["ingredient_id"])["kind"]


def left(item: Record) -> float | None:
    """What is left of something, the unopened bottles too, or None when nobody keeps track."""
    if item["remaining_ml"] is None or not item["size_ml"]:
        return None
    return item["remaining_ml"] + item["spares"] * item["size_ml"]


def needed(line: Record) -> float | None:
    """How many ml a recipe line asks for. None: not something that is measured, as a slice is."""
    if line["unit"] == TOP_UP:
        return 0  # whatever is left will do
    per = ML.get(line["unit"])
    return None if per is None else per * (line["amount"] or 1)


def poured(line: Record, times: float) -> float | None:
    """How many ml a line takes from the bottle when the recipe is made `times` times."""
    ml = TOP_UP_ML if line["unit"] == TOP_UP else needed(line)
    return None if ml is None else ml * times


# --- Density ---------------------------------------------------------------


def of_strength(abv: float) -> float:
    """Grams per ml of alcohol and water at 20 °C."""
    table = catalog.LISTS["strength_density"]
    for (low, heavy), (high, light) in zip(table, table[1:], strict=False):
        if abv <= high:
            return heavy + (light - heavy) * (abv - low) / (high - low)
    return table[-1][1]


def density(data: Data, ingredient_id: str, abv: float | None = None) -> float:
    """Grams per ml: what the user said, what is built in, both as near in the tree as can be; else a
    spirit by its strength, and anything else by its kind."""
    for one in bars.line_up(data, ingredient_id):
        said = data["ingredient_overrides"].get(one, {}).get("density") or bars.ingredient(data, one).get("density")
        if said:
            return said
    kind = bars.ingredient(data, ingredient_id)["kind"]
    if kind != "spirit":
        return catalog.LISTS["kind_density"].get(kind, 1)
    if abv is None:
        abv = bars.inherited(data, ingredient_id, "abv")
    return of_strength(40 if abv is None else abv)


# --- Weighing --------------------------------------------------------------


def _contents(data: Data, item: Record) -> float:
    """What a full one weighs without the bottle."""
    return item["size_ml"] * density(data, item["ingredient_id"], item["abv"])


def empty_weight(data: Data, item: Record) -> float | None:
    """What the bottle weighs with nothing in it: weighed, or worked out from a full one."""
    if item["empty_g"] is not None:
        return item["empty_g"]
    if item["full_g"] is None or not item["size_ml"]:
        return None
    return item["full_g"] - _contents(data, item)


def for_panel(data: Data) -> dict[str, Record]:
    """What the panel says next to an item with a size: its density, and what the bottle weighs."""
    return {
        item["id"]: {
            "density": round(density(data, item["ingredient_id"], item["abv"]), 4),
            "empty_g": None if (empty := empty_weight(data, item)) is None else round(empty, 1),
        }
        for item in data["items"].values()
        if item["size_ml"] and of(data, item) in MEASURED
    }


def check_weights(data: Data, item: Record) -> None:
    """Question what a bottle can't weigh, before it is kept."""
    empty, full, size = item["empty_g"], item["full_g"], item["size_ml"]
    if empty is None and full is None:
        return
    heaviest = HEAVIEST[0] + HEAVIEST[1] * size
    if empty is not None and full is not None:
        if not DENSITIES[0] <= (full - empty) / size <= DENSITIES[1]:
            raise SwizzleError("weights_disagree")
        return
    bottle = empty if empty is not None else full - _contents(data, item)
    if bottle <= 0:
        raise SwizzleError("weight_not_full")
    if bottle > heaviest:
        raise SwizzleError("weight_too_heavy")


def from_weight(data: Data, item: Record, grams: float) -> float:
    """What is left in an open bottle that weighs this much, in ml (SPEC §6a)."""
    size, full = item["size_ml"], item["full_g"]
    if (empty := empty_weight(data, item)) is None:
        raise SwizzleError("empty_unknown")
    # With both weights known it is how far between them the bottle is, and no density is needed.
    both = item["empty_g"] is not None and full is not None
    per_ml = (full - empty) / size if both else density(data, item["ingredient_id"], item["abv"])
    slack = SLACK if both else max(SLACK, SLACK_LEARNED * size * per_ml)
    contents = grams - empty
    if contents < -slack:
        raise SwizzleError("weight_too_low")
    if contents <= SLACK:
        raise SwizzleError("looks_empty")
    if contents > size * per_ml + slack:
        raise SwizzleError("weight_too_high")
    return round(min(contents / per_ml, size), 2)


def _measured(data: Data, item: Record, size_ml: float | None) -> Record:
    """The item with a size, or why nothing about it is measured in ml."""
    if of(data, item) not in MEASURED:
        raise SwizzleError("not_measured")
    if item["count"] is not None:
        raise SwizzleError("counted")
    if not (size := size_ml or item["size_ml"]):
        raise SwizzleError("size_missing")
    return item if size == item["size_ml"] else bars.resized(data, item, size)


def set_amount(data: Data, item_id: str, remaining_ml: float, size_ml: float | None) -> Record:
    """What is left, typed or set by eye."""
    item = _measured(data, records.get(data["items"], item_id), size_ml)
    if remaining_ml > item["size_ml"] + EXACT:
        raise SwizzleError("more_than_full")
    return bars.save_item(data, {"size_ml": item["size_ml"], "remaining_ml": remaining_ml}, item_id, None)


def weigh(data: Data, item_id: str, grams: float, what: str, size_ml: float | None) -> Record:
    """Put a bottle on a scale: as it is `now`, still `new`, or `empty`."""
    item = _measured(data, records.get(data["items"], item_id), size_ml)
    values: dict[str, Any] = {"size_ml": item["size_ml"]}
    if what == "now":
        values["remaining_ml"] = from_weight(data, item, grams)
    elif what == "empty":
        values |= {"empty_g": grams, "full_g": item["full_g"]}
    else:
        values |= {"full_g": grams, "empty_g": item["empty_g"]}
        if item["remaining_ml"] is None and not bars.is_open(item) and item["status"] != "out":
            values["remaining_ml"] = item["size_ml"]
    check_weights(data, {**item, **values})
    return bars.save_item(data, values, item_id, None)


# --- Taking from a bottle, and putting it back -------------------------------


def take(item: Record, ml: float, day: str) -> Record | None:
    """Pour from the open bottle, and from the next when it is finished. Returns what `put_back`
    needs, or None when nothing was lowered."""
    if (there := left(item)) is None or (ml := min(ml, there)) <= 0:
        return None
    before = {key: item[key] for key in ("status", "opened_on")}
    remaining, spares, opened = item["remaining_ml"], item["spares"], item["opened_on"]
    if opened is None and remaining >= item["size_ml"] - EXACT:
        opened = day
    remaining -= ml
    while remaining < -EXACT and spares > 0:
        remaining += item["size_ml"]
        spares -= 1
        opened = day
    remaining = round(remaining, 2) if remaining > EXACT else 0
    status = "out" if not remaining else "have" if spares != item["spares"] or item["status"] == "out" else item["status"]
    # Another bottle than the one somebody dismissed (SPEC §7c).
    not_first = item["not_first"] and spares == item["spares"]
    # An unopened one was bought (SPEC §6d).
    homemade = item["homemade"] and spares == item["spares"]
    records.changed(
        item,
        {
            **{"remaining_ml": remaining, "spares": spares, "status": status, "opened_on": opened},
            **{"not_first": not_first, "homemade": homemade},
        },
    )
    return {"ml": round(ml, 2), "count": None, "amount_at": item["amount_at"], "opened_on": opened, "before": before}


def take_count(item: Record, count: int) -> Record | None:
    """Take whole cans or bottles."""
    if item["count"] is None or (count := min(count, item["count"])) <= 0:
        return None
    before = {key: item[key] for key in ("status", "opened_on")}
    rest = item["count"] - count
    records.changed(item, {"count": rest, "status": item["status"] if rest else "out"})
    return {"ml": None, "count": count, "amount_at": item["amount_at"], "opened_on": item["opened_on"], "before": before}


def put_back(item: Record, took: Record) -> None:
    """Undo a `take`, unless somebody has said since what is left: that was right without it."""
    if took["amount_at"] != item["amount_at"]:
        return
    values: Record = {}
    if took["count"] is not None:
        if item["count"] is None:
            return
        values["count"] = item["count"] + took["count"]
    else:
        if left(item) is None:
            return
        remaining, spares = item["remaining_ml"] + took["ml"], item["spares"]
        while remaining > item["size_ml"] + EXACT:
            remaining -= item["size_ml"]
            spares += 1
        values |= {"remaining_ml": round(min(remaining, item["size_ml"]), 2), "spares": spares}
        if item["opened_on"] == took["opened_on"]:
            values["opened_on"] = took["before"]["opened_on"]
    if item["status"] == "out":
        values["status"] = took["before"]["status"] if took["before"]["status"] != "out" else "have"
    elif took["before"]["status"] == "low" and item["status"] == "have" and values.get("spares", 0) > item["spares"]:
        values["status"] = "low"
    records.changed(item, values)
