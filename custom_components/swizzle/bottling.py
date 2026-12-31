"""Mixing a drink by the bottle: what goes in, how much, the water, and whether it freezes (SPEC §7d).

The same sums as frontend/src/batch.ts. A test on each side holds them together: tests/fixtures/batches.json
is what both must give. Plain functions that change nothing; the batches themselves are in batches.py.
"""

from __future__ import annotations

from collections.abc import Collection
from datetime import date, timedelta
from math import floor

from . import amounts, bars, catalog, fresh, serving, strength
from .records import Data, Record

# Where a line of the recipe goes.
IN = "in"
MAY = "may"  # waits, but can be put in by hand
WAITS = "waits"

# How a drink is served from the bottle.
STRAIGHT = "straight"  # cold, as it is
OVER_ICE = "ice"
USUAL = "usual"  # shaken or stirred with ice, as the recipe says
SERVED = (STRAIGHT, OVER_ICE, USUAL)
MOST_WATER = 0.4  # of what is in the bottle
COLD = 0.2  # at the least, for what is poured cold: as for what is stirred

FULL = 0.95  # so there is room for what freezes
MOST = 200  # drinks

# What becomes of a bottle in a freezer: °C from where it begins to freeze. At -18 °C that is 35 and 25 %.
LIQUID, ICY, FRIDGE = "liquid", "icy", "fridge"
TO_SPARE, SLUSH = 1, 6

_NOT_MIXED = frozenset({"blend", "heat"})
_KEEPS_IN = strength.ALCOHOLIC | {"bitters", "syrup"}
_FRESH = frozenset({"juice", "mixer", "fresh", "pantry"})
WATER = "water"
_HOT_GLASS = "heatproof"


def where(data: Data, line: Record) -> str:
    """Whether a line goes in the bottle, waits, or waits unless somebody puts it in."""
    kind = bars.ingredient(data, line["ingredient_id"])["kind"]
    if line["how"] is None and _pinch(kind, line):
        return MAY
    if line["how"] not in (None, "muddle") or line["unit"] not in amounts.ML or line["unit"] == "rinse":
        return WAITS
    if bars.inherited(data, line["ingredient_id"], "fizzy"):
        return WAITS
    if kind in _KEEPS_IN or line["ingredient_id"] == WATER:
        return MAY if line["optional"] else IN
    return MAY if kind in _FRESH else WAITS


def _pinch(kind: str, line: Record) -> bool:
    """Salt and pepper: they season the whole bottle as well, and don't go off."""
    return kind == "pantry" and line["unit"] == "pinch"


def same_day(data: Data, line: Record) -> bool:
    """Whether a bottle with this in it is for the same day."""
    kind = bars.ingredient(data, line["ingredient_id"])["kind"]
    return kind in _FRESH and not _pinch(kind, line)


def goes_in(data: Data, version: Record, by_hand: Collection[int] = ()) -> list[int]:
    """Which lines go in the bottle, by their place in the recipe."""
    places = [where(data, line) for line in version["lines"]]
    return [n for n, place in enumerate(places) if place == IN or (place == MAY and n in by_hand)]


def _two(version: Record, put: Collection[int]) -> bool:
    """Two things or more that are measured, since one alone has a bottle already."""
    lines = [version["lines"][n] for n in put]
    return len({line["ingredient_id"] for line in lines if line["unit"] in amounts.ML} - {WATER}) > 1


def can_keep(data: Data, version: Record) -> bool:
    """Whether there is anything to mix days ahead, without what is fresh."""
    return version["method"] not in _NOT_MIXED and _two(version, goes_in(data, version))


def for_the_day(data: Data, version: Record) -> list[int]:
    """What is put in by hand to begin with, for a drink that is only worth mixing ahead with what is fresh in
    it: a jug for the same day, such as a Bloody Mary. Empty for any other drink."""
    if version["method"] in _NOT_MIXED or version["glass"] == _HOT_GLASS or can_keep(data, version):
        return []
    lines = [(n, line, where(data, line)) for n, line in enumerate(version["lines"]) if not line["optional"]]
    if any(line["how"] == "muddle" and place == WAITS for _, line, place in lines):
        return []  # what is pressed in the glass makes the drink
    hand = [n for n, _, place in lines if place == MAY]
    put = goes_in(data, version, hand)
    waits = sum(amounts.poured(line, 1) or 0 for _, line, place in lines if place == WAITS)
    # With more fizz than anything else there is little to win.
    return hand if _two(version, put) and sum(amounts.poured(version["lines"][n], 1) or 0 for n in put) >= waits else []


def can(data: Data, version: Record) -> bool:
    """Whether there is anything to mix ahead, to keep or for the same day."""
    return can_keep(data, version) or bool(for_the_day(data, version))


def of_one(version: Record, put: Collection[int]) -> float:
    """How many ml of one drink are in the bottle, before the water."""
    return sum(amounts.poured(version["lines"][n], 1) or 0 for n in put) / version["serves"]


def water(version: Record, served: str) -> float:
    """How much water to begin with, as a part of what is in the bottle: what the ice would have added."""
    iced = version["ice"] != "none" or version["method"] in strength.WITH_ICE
    if served == USUAL or not iced:
        return 0
    usual = strength.DILUTION[version["method"]]
    # What is built gets most of its water in the glass, from ice that isn't there when it is poured cold.
    return usual / 2 if served == OVER_ICE else max(usual, COLD)


def drinks_in(size_ml: float, each_ml: float) -> int:
    """How many whole drinks a bottle holds, with the water in them."""
    return min(MOST, floor(FULL * size_ml / each_ml + 1e-6)) if each_ml else 0


def percent(data: Data, version: Record, put: Collection[int], added: float) -> float | None:
    """How strong it is in the bottle, water included. None when that of something in it isn't known."""
    volume = alcohol = 0.0
    for line in (version["lines"][n] for n in put):
        abv = bars.inherited(data, line["ingredient_id"], "abv")
        if abv is None and bars.ingredient(data, line["ingredient_id"])["kind"] in strength.ALCOHOLIC:
            return None
        ml = amounts.poured(line, 1) or 0
        volume += ml
        alcohol += ml * (abv or 0)
    return alcohol / (volume * (1 + added)) if volume else None


def in_the_freezer(abv: float | None, at: float = serving.FREEZER) -> str | None:
    """What becomes of it at a temperature. None: nobody knows how strong it is."""
    if abv is None:
        return None
    colder = at - serving.freezes_at(abv)
    return LIQUID if colder >= TO_SPARE else ICY if colder >= -SLUSH else FRIDGE


def keeps(data: Data, version: Record, put: Collection[int]) -> int | None:
    """How many days it keeps: as long as what goes off first. 0: the same day. None: nothing in it does."""
    lines = [version["lines"][n] for n in put]
    days = [0 if same_day(data, one) else fresh.days(data, one["ingredient_id"]) for one in lines]
    return min((one for one in days if one is not None), default=None)


def freshness(data: Data, batch: Record, today: date) -> Record:
    """Its last good day, counted from the day it was made, and whether that is past or close (SPEC §6b)."""
    if (days := keeps(data, batch, batch["put"])) is None:
        return {"until": None, "state": None}
    until = date.fromisoformat(batch["made_on"]) + timedelta(days=days)
    left = (until - today).days
    soon = max(1, min(fresh.SOON, days // 3))
    return {"until": until.isoformat(), "state": fresh.PAST if left < 0 else fresh.CLOSE if left <= soon else None}


def to_add(batch: Record) -> Record:
    """What waits, as a recipe for one drink, and whether it takes ice."""
    put, serves = set(batch["put"]), batch["serves"]

    def one(line: Record) -> Record:
        return line if line["amount"] is None else {**line, "amount": line["amount"] / serves}

    usual = batch["served"] == USUAL
    ice = "none" if batch["served"] == STRAIGHT else batch["ice"] if usual or batch["ice"] != "none" else "cubes"
    return {
        **catalog.VERSION_DEFAULTS,
        "method": batch["method"] if usual else "build",
        "ice": ice,
        "lines": [one(line) for n, line in enumerate(batch["lines"]) if n not in put],
        "garnish": [one(line) for line in batch["garnish"]],
    }


def to_add_lines(batch: Record) -> list[Record]:
    """The lines of `to_add`, garnish and all."""
    waits = to_add(batch)
    return [*waits["lines"], *waits["garnish"]]
