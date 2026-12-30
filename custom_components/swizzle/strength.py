"""How strong a drink is, about: from its lines, and the water the ice adds.

The same sum as `strength()` in frontend/src/recipes.ts, for what the actions answer (SPEC §8c). A
test on each side holds them together: tests/fixtures/strengths.json is what both must give.
"""

from __future__ import annotations

from . import amounts, bars
from .records import Data, Record

# How much water the ice adds, as a part of what goes in: the usual figures, not a measurement.
DILUTION = {"shake": 0.25, "stir": 0.2, "throw": 0.2, "blend": 0.4, "swizzle": 0.35, "build": 0.1, "muddle": 0.1, "heat": 0}
WITH_ICE = frozenset({"shake", "stir", "throw", "blend"})
ALCOHOLIC = frozenset({"spirit", "liqueur", "fortified_wine", "wine", "beer_cider"})
WITHOUT = 0.5  # %; under this it is called without alcohol
BESIDE = "beside"


def _ml(line: Record) -> float:
    return amounts.poured(line, 1) or 0


def is_top(data: Data, line: Record) -> bool:
    """What goes in last, and isn't shaken or stirred with the ice."""
    if line["how"]:
        return False
    return line["unit"] == amounts.TOP_UP or (
        line["unit"] != "rinse" and bool(bars.inherited(data, line["ingredient_id"], "fizzy"))
    )


def of_drink(data: Data, version: Record) -> float | None:
    """The estimated strength in %, or None when an ingredient's own isn't known. Of the drink itself:
    not of what is served beside it."""
    volume = alcohol = 0.0
    for line in version["lines"]:
        kind = bars.ingredient(data, line["ingredient_id"])["kind"]
        if kind in ("fresh", "pantry") or line["optional"] or line["how"] == BESIDE:
            continue
        abv = bars.inherited(data, line["ingredient_id"], "abv")
        if abv is None and kind in ALCOHOLIC:
            return None
        ml = _ml(line)
        volume += ml
        alcohol += ml * (abv or 0) / 100
    if not volume:
        return None
    iced = version["ice"] != "none" or version["method"] in WITH_ICE
    still = sum(_ml(line) for line in version["lines"] if line["how"] != BESIDE and not is_top(data, line))
    return 100 * alcohol / (volume + (still * DILUTION[version["method"]] if iced else 0))


def has_alcohol(data: Data, version: Record) -> bool:
    """Whether there is any in it. Where the strength isn't known, something in it is sure to have some."""
    percent = of_drink(data, version)
    if percent is None:
        kinds = {bars.ingredient(data, line["ingredient_id"])["kind"] for line in version["lines"]}
        return bool(kinds & ALCOHOLIC)
    return percent >= WITHOUT


def of_item(data: Data, item: Record) -> float | None:
    """What the label says, else what is usual for its style."""
    return item["abv"] if item["abv"] is not None else bars.inherited(data, item["ingredient_id"], "abv")
