"""What so many drinks take together at a bar, and what to buy for them (SPEC §7e, What to buy).

For a menu's "For guests" and for an evening that is prepared. Plain functions that change nothing. What
counts as having something is matching.py's to say; here it is about how much of it there is.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, field, replace
from datetime import date
from math import ceil
from typing import Any

from . import amounts, bars, bottling, catalog, matching, pours
from .matching import ICE, Fetch, Stock, Way
from .records import Data, Record

# What one of something gives, on the careful side: ml when it is squeezed, blended or separated, and how
# many slices, wedges and twists. The same fruit gives both juice and peel.
ONE_GIVES: dict[str, dict[str, float]] = {
    "lemon": {"ml": 40, "slice": 6, "wedge": 6, "twist": 6},
    "lime": {"ml": 25, "slice": 6, "wedge": 6, "twist": 6},
    "orange": {"ml": 70, "slice": 6, "wedge": 6, "twist": 6},
    "grapefruit": {"ml": 150, "slice": 6, "wedge": 6, "twist": 6},
    "peach": {"ml": 80, "slice": 6, "wedge": 6},
    "strawberry": {"ml": 12, "slice": 3},
    "passion_fruit": {"ml": 20},
    "pineapple": {"slice": 10, "wedge": 16},
    "cucumber": {"slice": 25},
    "apple": {"slice": 10, "wedge": 8},
    "egg": {"ml": 30},
}
PEEL = "twist"

# How big a bottle or a can usually is, by kind; where drinks are measured in ounces, the American one.
USUAL_ML = {"spirit": 700, "liqueur": 700, "fortified_wine": 750, "wine": 750, "beer_cider": 330}
USUAL_OZ = {**USUAL_ML, "spirit": 750, "liqueur": 750, "beer_cider": 355}

# Ice in grams for one drink: in the shaker or the mixing glass, and in the glass.
SHAKER_ICE = 150
GLASS_ICE = {"none": 0, "crushed": 250}
CUBES = 150
MUCH_ICE = 1000  # more than a home has without thinking of it

BATCH_FROM = 4  # drinks; fewer aren't worth a bottle


@dataclass
class _Ask:
    """One thing that is asked for: a line of a recipe for all who have it, or something served as it is."""

    line: Record
    ml: float | None
    units: float  # how many of what isn't measured
    versions: tuple[str, ...]
    served: Record | None = None  # the item, when it is that very thing
    each: float | None = None  # ml in one can or glass of it
    way: Way | None = None
    short: float = 0  # ml that no bar has
    had: float = 0  # ml that there is, when that isn't enough
    first: str | None = None  # the item it is had from
    made_ml: float | None = None  # how much of it is made from something else
    fruit: str | None = None  # the whole fruit there are too few of
    making: tuple[str, float] | None = None  # what is made for it at home, and how much, also when that is from what is bought


@dataclass
class _Buy:
    """One thing to buy."""

    ingredient_id: str
    item_id: str | None = None
    ml: float = 0
    each: float | None = None
    count: int | None = None
    units: dict[str, float] = field(default_factory=dict)
    left_ml: float | None = None
    left_count: int | None = None
    optional: bool = True
    low: bool = False
    versions: dict[str, None] = field(default_factory=dict)

    def add(self, ask: _Ask) -> None:
        self.optional = self.optional and ask.line["optional"]
        self.versions |= dict.fromkeys(ask.versions)


class _Plan:
    def __init__(self, data: Data, bar_id: str, day: date | None) -> None:
        self.data = data
        self.bar_id = bar_id
        self.stock = Stock(data, bar_id, day)
        self.taken: dict[str, float] = {}
        self.others = [bar for bar in self.stock.bars if bar != bar_id]

    # --- What there is -------------------------------------------------------

    def left(self, item_id: str, each: float | None = None) -> float | None:
        """How many ml of an item nobody has asked for yet. None: nobody keeps track, so it is taken to do."""
        item = self.data["items"][item_id]
        there = amounts.left(item)
        if there is None and item["count"] is not None:
            size = item["size_ml"] or each or USUAL_ML.get(amounts.of(self.data, item))
            there = size and item["count"] * size
        return None if there is None else max(0, there - self.taken.get(item_id, 0))

    def pour(self, items: Iterable[str], need: float, each: float | None = None) -> tuple[float, list[str]]:
        """Take so much from these, one after the other. Returns what is still needed, and which were used."""
        used = []
        for one in items:
            if need <= amounts.EXACT:
                break
            if (left := self.left(one, each)) is None:
                return 0, [*used, one]
            if left > amounts.EXACT:
                self.taken[one] = self.taken.get(one, 0) + min(left, need)
                need -= min(left, need)
                used.append(one)
        return (need if need > amounts.EXACT else 0), used

    def items(self, ask: _Ask, places: Iterable[str | None]) -> list[str]:
        """What would do for it in some places: the bottle it names first."""
        places = tuple(places)
        if ask.served is not None:
            what = bars.thing(ask.served)
            same = [one for one in self.data["items"].values() if one["bar_id"] in places and bars.thing(one) == what]
            return [one["id"] for one in same if matching.on_hand(one)]
        found = [one for place in places for one in self.stock.all_for(ask.line["ingredient_id"], place)]
        return sorted(found, key=lambda one: (one != ask.line["item_id"], self.stock.is_past(one)))

    # --- One thing -----------------------------------------------------------

    def meet(self, ask: _Ask) -> None:
        """Find it, in the order of SPEC §5. What isn't measured is there or not, as in a recipe."""
        asked = ask.line["ingredient_id"]
        if ask.ml is None:
            ask.way = self.stock.find(asked, self.bar_id, ask.line["item_id"], swaps=True)
            ask.first = next(iter(ask.way.uses), None) if ask.way else None
            return
        rest, here = self.pour(self.items(ask, (self.bar_id, None)), ask.ml, ask.each)
        uses, ask.first = tuple(here), next(iter(here), None)
        if not rest:
            rule = "bottle" if ask.line["item_id"] in here else "tree"
            ask.way = Way(rule, ask.first, uses=uses)
            return
        made = None
        if ask.served is None:
            made = self.stock.make(asked, self.bar_id)
            if made and not made.fetch:
                ask.way, ask.made_ml = Way("made", made=made.made, uses=(*uses, *made.uses)), rest
                return
            if self.stock.assumed(asked, self.bar_id):
                ask.way = Way("staple", uses=uses)
                return
            if swap := self.swap(asked, rest, (self.bar_id, None)):
                ask.way, ask.made_ml = swap, rest
                return
        for other in self.others:
            before = dict(self.taken)
            still, there = self.pour(self.items(ask, (other,)), rest, ask.each)
            if there and not still:
                fetch = tuple(Fetch(asked, one, other) for one in there)
                ask.way = Way("tree", fetch=fetch, uses=(*uses, *there))
                return
            if ask.served is None and self.stock.assumed(asked, other):
                self.taken = before
                ask.way = Way("staple", fetch=(Fetch(asked, None, other),), uses=uses)
                return
            # Not enough alone: it is fetched all the same, and the rest from the next one, or bought.
            rest, ask.first = still, ask.first or next(iter(there), None)
        ask.way, ask.made_ml = made, rest
        if made is None:
            ask.short, ask.had = rest, ask.ml - rest

    def swap(self, asked: str, need: float, places: tuple[str | None, ...]) -> Way | None:
        """What the household lets stand in for it here, when there is enough of that."""
        for one in bars.swaps_for(self.data, asked):
            before = dict(self.taken)
            still, there = self.pour([item for place in places for item in self.stock.all_for(one, place)], need)
            if there and not still:
                return Way("tree", there[0], swap=one, uses=tuple(there))
            self.taken = before
            if (made := self.stock.make(one, self.bar_id)) and not made.fetch:
                return Way("made", made=made.made, swap=one, uses=made.uses)
            if self.stock.assumed(one, self.bar_id):
                return Way("staple", swap=one)
        return None

    # --- Whole fruit and eggs --------------------------------------------------

    def whole(self, asks: list[_Ask]) -> dict[str, tuple[float, list[_Ask]]]:
        """How many of each fruit, and of eggs, it all takes, and what for."""
        flesh: dict[str, float] = {}
        peel: dict[str, float] = {}
        what_for: dict[str, list[_Ask]] = {}

        def add(ingredient_id: str, ml: float | None, unit: str, units: float, ask: _Ask) -> None:
            if (gives := ONE_GIVES.get(ingredient_id)) is None:
                return
            if ml is not None:
                part = ml / gives["ml"] if "ml" in gives else 0
            else:
                part = units / gives.get(unit, 1)
            into = peel if unit == PEEL else flesh
            into[ingredient_id] = into.get(ingredient_id, 0) + part
            what_for.setdefault(ingredient_id, []).append(ask)

        def made(ingredient_id: str, ml: float | None, unit: str, units: float, ask: _Ask) -> None:
            """What it is made from, which may be made itself: sour mix from lemon juice, and that from lemons."""
            parts = bars.ingredient(self.data, ingredient_id).get("from")
            if not parts:
                return add(ingredient_id, ml, unit, units, ask)
            for part in parts:
                made(part, ml and ml / (len(parts) if ingredient_id == "sour_mix" else 1), unit, units, ask)
            return None

        for ask in asks:
            way, unit = ask.way, ask.line["unit"]
            if ask.served is not None:
                continue
            if way is None:
                add(self.stock.purchase(ask.line["ingredient_id"], self.bar_id), None if ask.ml is None else ask.short, unit, ask.units, ask)
            elif way.made:
                # What there was of the thing itself is poured first, and the rest is made.
                made(way.made, ask.made_ml if ask.ml is not None else None, unit, ask.units, ask)
            elif way.uses:
                add(self.data["items"][way.uses[0]]["ingredient_id"], ask.ml, unit, ask.units, ask)
        return {one: (max(flesh.get(one, 0), peel.get(one, 0)), some) for one, some in what_for.items()}

    def counted(self, ingredient_id: str, places: Iterable[str | None]) -> int | None:
        """How many there are in some places. None: nobody has counted them."""
        there = [self.data["items"][one] for place in places for one in self.stock.all_for(ingredient_id, place)]
        if any(one["count"] is None for one in there):
            return None
        return sum(one["count"] for one in there)

    # --- What to buy -------------------------------------------------------------

    def size(self, ingredient_id: str, item: Record | None = None) -> float | None:
        """How big a bottle of it is: that one, else the last one the household had, else the usual."""
        if item is not None and item["size_ml"]:
            return item["size_ml"]
        own = [one for one in self.data["items"].values() if one["size_ml"] and ingredient_id in self.stock.up(one["ingredient_id"])]
        if own:
            return max(own, key=lambda one: one["updated_at"])["size_ml"]
        us = self.data["settings"].get("units") == "oz"
        return (USUAL_OZ if us else USUAL_ML).get(bars.ingredient(self.data, ingredient_id)["kind"])

    def to_buy(self, asks: list[_Ask]) -> list[_Buy]:
        found: dict[tuple[str, str | None], _Buy] = {}

        def put(ingredient_id: str, ask: _Ask, item: Record | None = None) -> _Buy:
            one = found.setdefault((ingredient_id, item and item["id"]), _Buy(ingredient_id, item and item["id"]))
            one.add(ask)
            return one

        for ask in asks:
            if ask.way is not None and ask.way.made and ask.made_ml:
                ask.making = (ask.way.made, ask.made_ml)
            elif ask.way is None and ask.short and self.stock.purchase(ask.line["ingredient_id"], self.bar_id) != ask.line["ingredient_id"]:
                ask.making = (ask.line["ingredient_id"], ask.short)
        for fruit, (need, some) in self.whole(asks).items():
            need = ceil(round(need, 3))
            here = self.counted(fruit, (self.bar_id, None))
            if here is None or here >= need:
                continue
            there = self.counted(fruit, self.others)
            if there is None or here + there >= need:
                other = next(bar for bar in self.others if self.stock.all_for(fruit, bar))
                fetch = (Fetch(fruit, self.stock.all_for(fruit, other)[0], other),)
                for ask in some:
                    if ask.way is not None and not ask.way.fetch:
                        ask.way = replace(ask.way, fetch=fetch)
                continue
            for ask in some:
                one = put(fruit, ask)
                one.count, one.left_count = need - here - there, here + there or None
                ask.fruit, ask.way = fruit, None
                ask.first = next((i for bar in (self.bar_id, None, *self.others) for i in self.stock.all_for(fruit, bar)), None)
        for ask in asks:
            if ask.fruit is not None:
                continue
            if ask.way is not None:
                # Whoever marked it as low knows better than Swizzle, which doesn't know how much it is.
                item = self.data["items"].get(ask.first) if ask.first else None
                if item and item["status"] == "low" and self.left(item["id"], ask.each) is None and not ask.way.made:
                    one = put(item["ingredient_id"], ask, item if item["label"] or ask.served else None)
                    one.low, one.ml, one.each = True, one.ml + (ask.ml or 0), ask.each
                continue
            buy = self.stock.purchase(ask.line["ingredient_id"], self.bar_id)
            named = ask.served or self.data["items"].get(ask.line["item_id"])
            one = put(named["ingredient_id"] if named else buy, ask, named)
            if ask.ml is None:
                if named or buy == ask.line["ingredient_id"]:
                    one.units[ask.line["unit"]] = one.units.get(ask.line["unit"], 0) + ask.units
            elif named or buy == ask.line["ingredient_id"]:
                # Of sugar for a syrup nobody can say how much: enough is what a shop sells.
                one.ml += ask.short
                one.each = ask.each or one.each
                if ask.had > amounts.EXACT:
                    one.left_ml = max(one.left_ml or 0, ask.had)
        self.together(found)
        for one in found.values():
            self.in_bottles(one)
        return list(found.values())

    def together(self, found: dict[tuple[str, str | None], _Buy]) -> None:
        """A bottle of London dry is also for what asks for any gin: then there is one thing to buy."""
        for key, one in list(found.items()):
            if one.item_id is not None or one.count is not None:
                continue
            into = next(
                (
                    other
                    for other in found.values()
                    if other is not one and other.count is None and other.low == one.low and one.ingredient_id in self.stock.up(other.ingredient_id)
                ),
                None,
            )
            if into is None:
                continue
            into.ml += one.ml
            into.optional = into.optional and one.optional
            into.versions |= one.versions
            into.left_ml = into.left_ml or one.left_ml
            for unit, units in one.units.items():
                into.units[unit] = into.units.get(unit, 0) + units
            del found[key]

    def in_bottles(self, one: _Buy) -> None:
        """How many bottles or cans that is."""
        kind = bars.ingredient(self.data, one.ingredient_id)["kind"]
        if one.count is not None:
            return
        if kind == "bitters":
            one.count, one.ml = 1, 0
        elif one.ml and (size := self.size(one.ingredient_id, self.data["items"].get(one.item_id)) or one.each):
            one.count, one.each = ceil(round(one.ml / size, 3)), size


def _usual_serving(data: Data, item: Record) -> float:
    """How much one of something is, served as it is: a can or small bottle of it, else a glass."""
    size = item["size_ml"]
    if amounts.of(data, item) in pours.OPENED and size and size <= pours.OPENED_ML:
        return size
    return pours.glass_ml(data, item)


def _ice(version: Record, servings: float) -> float:
    glass = GLASS_ICE.get(version["ice"], CUBES)
    return servings * (glass + (SHAKER_ICE if version["method"] in matching.ICED_METHODS else 0))


def plan(
    data: Data,
    wanted: Iterable[tuple[str, int]],
    bar_id: str,
    day: date | None = None,
    served: Iterable[tuple[str, str, int]] = (),
) -> Record:
    """What it all takes at a bar on a day, whether it is there, and what to buy.

    `wanted` are versions and how many drinks of each; `served` is what is served as it is: `item_id` or
    `ingredient_id`, which one, and how many.

    - `needs`: each ingredient once for each way it is met: how much of it in ml, how many of what isn't
      measured, by unit, and how it is met, as a recipe's line says it; None when it is there.
    - `buy`: what to buy, with how many (`count`) of which size, or how many ml, or by unit.
    - `bottled`: how many are poured from which batch. `ahead`: what can be mixed by the bottle, and `make`,
      what is made at home from something else, in ml.
    - `ice_g`: how much ice, about.
    """
    it = _Plan(data, bar_id, day)
    asks: list[_Ask] = []
    bottled: list[Record] = []
    ahead: list[Record] = []
    ice = 0.0

    def ask(version: Record, times: float, *of: str) -> None:
        for line in (*version["lines"], *version["garnish"]):
            asks.append(_Ask(line, amounts.poured(line, times), (line["amount"] or 1) * times, of))

    for version_id, servings in wanted:
        version, left = catalog.VERSIONS.get(version_id) or data["versions"][version_id], servings
        there = [one for one in data["batches"].values() if one["version_id"] == version_id and one["left"] and one["bar_id"] in (bar_id, None)]
        for batch in sorted(there, key=lambda one: one["made_on"]):
            if n := min(left, batch["left"]):
                adds = bottling.to_add(batch)
                ask(adds, n, version_id)
                ice += _ice(adds, n)
                bottled.append({"batch_id": batch["id"], "version_id": version_id, "servings": n})
                left -= n
        if left:
            ask(version, left / version["serves"], version_id)
            ice += _ice(version, left)
            if left >= BATCH_FROM and bottling.can_keep(data, version):
                ahead.append({"version_id": version_id, "servings": min(left, bottling.MOST)})
    for key, one, servings in served:
        if one == matching.WATER:
            continue
        item = data["items"][one] if key == "item_id" else None
        like = item or {**bars.ITEM_DEFAULTS, "ingredient_id": one, "size_ml": it.size(one)}
        each = _usual_serving(data, like)
        line = {**catalog.LINE_DEFAULTS, "ingredient_id": like["ingredient_id"]}
        asks.append(_Ask(line, each * servings, servings, (), item, each))
    if ice:
        asks.append(_Ask({**catalog.LINE_DEFAULTS, "ingredient_id": ICE, "unit": None}, None, 0, ()))

    # What has to be there goes before what may be left out, and the most before the least, as in a recipe.
    for one in sorted(asks, key=lambda one: (one.served is None, one.line["optional"], -(one.ml or 0))):
        it.meet(one)
    buy = it.to_buy(asks)
    return {
        "needs": _needs(it, asks),
        "buy": [_told(one, ice) for one in sorted(buy, key=lambda one: (one.low, one.optional))] + _more_ice(asks, ice),
        "bottled": bottled,
        "ahead": ahead,
        "make": _make(asks),
        "ice_g": round(ice) or None,
    }


def _told(one: _Buy, ice: float) -> Record:
    ml = ceil(round(one.ml / 10, 3)) * 10 if one.ml and one.count is None else None
    return {
        "ingredient_id": one.ingredient_id,
        "item_id": one.item_id,
        "count": one.count,
        "size_ml": one.each if one.count is not None else None,
        "ml": ml,
        "grams": round(ice) if one.ingredient_id == ICE else None,
        "units": {} if one.count is not None else {unit: ceil(round(n, 3)) for unit, n in one.units.items() if unit},
        "left_ml": one.left_ml and round(one.left_ml, 2),
        "left_count": one.left_count,
        "optional": one.optional,
        "maybe": one.low,  # it is at home, and may be enough
        "versions": list(one.versions),
    }


def _more_ice(asks: list[_Ask], ice: float) -> list[Record]:
    """Ice that is taken to be at home, when it is a lot."""
    of = next((one for one in asks if one.line["ingredient_id"] == ICE and one.line["unit"] is None), None)
    if of is None or of.way is None or ice < MUCH_ICE:
        return []
    return [{**_told(_Buy(ICE, optional=False), ice), "maybe": True}]


def _make(asks: list[_Ask]) -> list[Record]:
    made: dict[str, float] = {}
    for one in asks:
        if one.making:
            made[one.making[0]] = made.get(one.making[0], 0) + one.making[1]
    return [{"ingredient_id": one, "ml": round(ml, 2)} for one, ml in made.items()]


def _needs(it: _Plan, asks: list[_Ask]) -> list[Record]:
    told: dict[Any, Record] = {}
    for ask in asks:
        line, way = ask.line, ask.way
        item_id = ask.served["id"] if ask.served else line["item_id"]
        past: list[str] = []
        if way is None:
            wants = ask.fruit or it.stock.purchase(line["ingredient_id"], it.bar_id)
            state = {"how": "missing", "buy": wants}
            if ask.first is not None:
                left = ask.had if ask.ml is not None and ask.had else None
                state = {"how": "not_enough", "item_id": ask.first, "left": left, "buy": wants}
        else:
            state = matching.said_of(line, way, it.stock, it.bar_id)
            past = (state or {}).pop("past", [])
            if state and state["how"] == "there":
                state = None
        # A bottle that is named is another thing than any bottle of it.
        met = (state["how"], state.get("item_id"), state.get("use"), state.get("made"), str(state.get("fetch"))) if state else None
        one = told.setdefault(
            (line["ingredient_id"], item_id, met),
            {"ingredient_id": line["ingredient_id"], "item_id": item_id, "ml": None, "units": {}, "optional": True, "state": state, "past": False},
        )
        one["optional"] = one["optional"] and line["optional"]
        one["past"] = one["past"] or bool(past)
        if ask.ml is not None:
            one["ml"] = (one["ml"] or 0) + ask.ml
        elif line["unit"]:
            one["units"][line["unit"]] = one["units"].get(line["unit"], 0) + ask.units
    for one in told.values():
        one["ml"] = None if one["ml"] is None else round(one["ml"], 2)
        one["units"] = {unit: round(count, 2) for unit, count in one["units"].items()}
    return list(told.values())
