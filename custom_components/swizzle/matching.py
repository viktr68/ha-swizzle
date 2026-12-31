"""What can be made from what is in the bars, and what one purchase would add (SPEC §5).

The one place that answers it: the panel, the sensors and the actions all read `matches()`. Like
`bars.py`, plain functions on the store's data. Nothing here changes anything.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import dataclass, replace
from datetime import date
from typing import Any

from . import amounts, bars, bottling, catalog, fresh
from .records import Data, Record

# A version's state at a bar, the best first.
READY = "ready"
SWAP = "swap"
FETCH = "fetch"
SHORT = "short"
STATES = (READY, SWAP, FETCH, SHORT)

ICE = "ice"
WATER = "water"
# Made with ice whatever the glass holds, as the steps of the recipe say.
ICED_METHODS = frozenset({"shake", "stir", "throw", "blend", "swizzle"})

# The groups of what is served as it is (SPEC §4a), in the order they are shown.
GROUPS = ("beer", "wine", "soft", "other")
_GROUP_OF_KIND = {"beer_cider": "beer", "wine": "wine", "fortified_wine": "wine", "juice": "soft", "mixer": "soft"}


def group_of(kind: str) -> str:
    """The group in which something of this kind is served as it is."""
    return _GROUP_OF_KIND.get(kind, "other")


def on_hand(item: Record) -> bool:
    """Whether an item counts. A spare does, also when the open bottle is out: it only needs opening.

    Whether there is enough of it is for `Stock.find`, which knows what the recipe needs. A date that
    has passed never stops an item from counting: it only gets a flag (SPEC §5, Past its best).
    """
    return item["status"] != "out" or item["spares"] > 0


@dataclass(frozen=True)
class Fetch:
    """Something that stands at another bar. No item: a staple that bar is assumed to have."""

    ingredient_id: str
    item_id: str | None
    bar_id: str


@dataclass(frozen=True)
class Way:
    """How a recipe line is met."""

    rule: str  # "bottle", "tree", "made" or "staple"
    item_id: str | None = None  # what is used, when it is one item at this bar
    made: str | None = None  # the ingredient that is made, by the "made from" rule
    fetch: tuple[Fetch, ...] = ()
    swap: str | None = None  # the ingredient that stands in, by one of the rules above (rule 5)
    uses: tuple[str, ...] = ()  # every item in it, also what something is made from or fetched


# How many ml of an item other lines of the same recipe have already asked for.
type Taken = Mapping[str, float]
NOTHING: Taken = {}


class Stock:
    """What is in the bars that are in use, looked up by ingredient."""

    def __init__(self, data: Data, also: str | None = None, today: date | None = None) -> None:
        """`also` is a bar that counts though it may be put away. Without `today` nothing is old."""
        self.data = data
        self.fresh = fresh.everything(data, today) if today else {}
        self.items: dict[str, Record] = data["items"]
        self.bars = [bar["id"] for bar in data["bars"].values() if not bar["away"] or bar["id"] == also]
        self._up: dict[str, tuple[str, ...]] = {}
        self._memo: dict[tuple[str, str, float | None, bool], Way | None] = {}

        # What can be made, under everything it is a kind of: a line can ask for any of those.
        self._makes: dict[str, list[str]] = {}
        for ingredient in (*catalog.INGREDIENTS.values(), *data["ingredients"].values()):
            if ingredient.get("from"):
                for above in self.up(ingredient["id"]):
                    self._makes.setdefault(above, []).append(ingredient["id"])
        for asked, makes in self._makes.items():
            makes.sort(key=lambda one: self.up(one).index(asked))  # the closest first

        # By bar (None: shared), the items for every ingredient they are, or are a kind of, the best first.
        self._at: dict[str | None, dict[str, list[str]]] = {None: {}, **{bar: {} for bar in self.bars}}
        self._marked_out: dict[str | None, set[str]] = {place: set() for place in self._at}
        for item in sorted(self.items.values(), key=lambda one: (self.is_past(one["id"]), one["status"] != "have")):
            if (place := item["bar_id"]) not in self._at:
                continue  # its bar is put away
            if not on_hand(item):
                self._marked_out[place].add(item["ingredient_id"])
                continue
            for asked in self.up(item["ingredient_id"]):
                self._at[place].setdefault(asked, []).append(item["id"])

    def up(self, ingredient_id: str) -> tuple[str, ...]:
        """What an ingredient counts as: itself and what is above it in the tree.

        It ends at a flavoured one: a citrus vodka is no vodka to a recipe that just says vodka.
        """
        if ingredient_id not in self._up:
            line = bars.line_up(self.data, ingredient_id)
            ends = (n for n, one in enumerate(line, 1) if bars.ingredient(self.data, one).get("flavoured"))
            self._up[ingredient_id] = tuple(line[: next(ends, None)])
        return self._up[ingredient_id]

    def is_past(self, item_id: str) -> bool:
        """Whether it is past its best. It still counts; another that isn't goes first."""
        return self.fresh.get(item_id, {}).get("state") == fresh.PAST

    def enough(self, item_id: str, need: float | None, taken: Taken = NOTHING) -> bool:
        """Whether an item has as many ml as are needed. It has, where nobody keeps track (SPEC §5)."""
        if need is None or (left := amounts.left(self.items[item_id])) is None:
            return True
        left -= taken.get(item_id, 0)
        return left > amounts.EXACT and left >= need - amounts.EXACT

    def item_for(
        self, ingredient_id: str, place: str | None, need: float | None = None, taken: Taken = NOTHING
    ) -> str | None:
        """An item in one place (None: shared) that is this ingredient or a kind of it, with enough left."""
        items = self._at[place].get(ingredient_id, ())
        return next((one for one in items if self.enough(one, need, taken)), None)

    def assumed(self, ingredient_id: str, bar_id: str) -> bool:
        """Whether it is a staple that isn't marked out, at this bar or for all of them."""
        return bool(bars.ingredient(self.data, ingredient_id).get("staple")) and not (
            ingredient_id in self._marked_out[bar_id] or ingredient_id in self._marked_out[None]
        )

    def _has(self, item_id: str, places: tuple[str | None, ...], need: float | None, taken: Taken) -> bool:
        """Whether that very item is in one of these places, with enough left."""
        item = self.items.get(item_id)
        return (
            item is not None and item["bar_id"] in places and on_hand(item) and self.enough(item_id, need, taken)
        )

    def find(
        self,
        ingredient_id: str,
        bar_id: str,
        item_id: str | None = None,
        bought: frozenset[str] = frozenset(),
        need: float | None = None,
        taken: Taken = NOTHING,
        swaps: bool = False,
    ) -> Way | None:
        """How a line asking for this is met at this bar, or None when no bar in use has it, or has
        enough of it.

        `item_id` is the bottle the line names. `bought` are ingredients to take as on hand here.
        `need` is how many ml the line asks for, where it asks for ml, and `taken` what the lines
        before it take from which items. `swaps`: what the user lets stand in for it will do too.
        """
        if item_id is None and not bought and not taken:
            key = (ingredient_id, bar_id, need, swaps)
            if key not in self._memo:
                self._memo[key] = self._find(ingredient_id, bar_id, None, bought, frozenset(), need, taken, swaps)
            return self._memo[key]
        return self._find(ingredient_id, bar_id, item_id, bought, frozenset(), need, taken, swaps)

    def _find(
        self,
        ingredient_id: str,
        bar_id: str,
        item_id: str | None,
        bought: frozenset[str],
        making: frozenset[str],
        need: float | None = None,
        taken: Taken = NOTHING,
        swaps: bool = False,
    ) -> Way | None:
        # 1. The bottle it names.
        if item_id is not None and self._has(item_id, (bar_id, None), need, taken):
            return Way("bottle", item_id, uses=(item_id,))
        # 2. The tree.
        here = [one for place in (bar_id, None) if (one := self.item_for(ingredient_id, place, need, taken))]
        if here:
            found = min(here, key=self.is_past)
            return Way("tree", found, uses=(found,))
        if any(ingredient_id in self.up(one) for one in bought):
            return Way("tree")
        # 3. Made from something here.
        made = self._make(ingredient_id, bar_id, bought, making)
        if made is not None and not made.fetch:
            return made
        # 4. A staple.
        if self.assumed(ingredient_id, bar_id):
            return Way("staple")
        # 5. A swap the user allowed, there by any of the rules above.
        allowed = bars.swaps_for(self.data, ingredient_id) if swaps else ()
        instead = [
            replace(way, swap=one)
            for one in allowed
            if (way := self._find(one, bar_id, None, bought, making, need, taken)) is not None
        ]
        if (swap := next((way for way in instead if not way.fetch), None)) is not None:
            return swap

        # Not met here. At another bar in use?
        others = [bar for bar in self.bars if bar != bar_id]
        for other in others:
            if item_id is not None and self._has(item_id, (other,), need, taken):
                return Way("bottle", fetch=(Fetch(ingredient_id, item_id, other),), uses=(item_id,))
        for other in others:
            if (found := self.item_for(ingredient_id, other, need, taken)) is not None:
                return Way("tree", fetch=(Fetch(ingredient_id, found, other),), uses=(found,))
        for other in others:
            if self.assumed(ingredient_id, other):
                return Way("staple", fetch=(Fetch(ingredient_id, None, other),))
        return made or next(iter(instead), None)

    def _make(
        self, ingredient_id: str, bar_id: str, bought: frozenset[str], making: frozenset[str]
    ) -> Way | None:
        """Make it, or a kind of it, from what is on hand; with as little to fetch as possible."""
        best: Way | None = None
        for made in self._makes.get(ingredient_id, ()):
            sources = bars.ingredient(self.data, made)["from"]
            if made in making or any(ingredient_id in self.up(source) for source in sources):
                continue  # nothing is made from itself: a sugar cube is no way to have sugar
            parts = [self._find(source, bar_id, None, bought, making | {made}) for source in sources]
            if any(part is None for part in parts):
                continue
            way = Way(
                "made",
                made=made,
                fetch=_distinct(part.fetch for part in parts if part),
                uses=tuple(dict.fromkeys(one for part in parts if part for one in part.uses)),
            )
            if best is None or len(way.fetch) < len(best.fetch):
                best = way
        return best

    def purchase(self, ingredient_id: str, bar_id: str) -> str:
        """What to buy for something no bar in use has: lemons, not lemon juice, when one thing is all
        that is missing to make it."""
        seen: set[str] = set()
        while ingredient_id not in seen:
            seen.add(ingredient_id)
            parts = bars.ingredient(self.data, ingredient_id).get("from") or ()
            missing = [part for part in parts if self.find(part, bar_id) is None]
            if len(missing) != 1:
                break
            ingredient_id = missing[0]
        return ingredient_id


def _distinct(some: Iterable[tuple[Fetch, ...]]) -> tuple[Fetch, ...]:
    return tuple(dict.fromkeys(one for fetches in some for one in fetches))


# --- One version at one bar -------------------------------------------------


def _used(way: Way | None) -> list[str]:
    """The items a line is poured from, here or fetched. What something is made from is not measured."""
    if way is None or way.made:
        return []
    return [one for one in (way.item_id, *(fetch.item_id for fetch in way.fetch)) if one is not None]


def _ways(
    stock: Stock, lines: list[Record], bar_id: str, needs: list[float | None]
) -> tuple[list[Way | None], Taken]:
    """How each line is met, when two lines that want the same bottle share what is left in it.

    What has to be there goes before what may be left out, and the most before the least, so that
    where the lines stand in the recipe makes no difference.
    """
    ways: list[Way | None] = [None] * len(lines)
    taken: dict[str, float] = {}
    for n in sorted(range(len(lines)), key=lambda n: (lines[n]["optional"], -(needs[n] or 0))):
        line, need = lines[n], needs[n]
        ways[n] = way = stock.find(line["ingredient_id"], bar_id, line["item_id"], need=need, taken=taken, swaps=True)
        if need:
            for item_id in _used(way):
                if amounts.left(stock.items[item_id]) is not None:
                    taken[item_id] = taken.get(item_id, 0) + need
    return ways, taken


def _shown(line: Record, way: Way | None, stock: Stock, bar_id: str) -> Record | None:
    """What there is to say about a line. Nothing, when it is simply there."""
    if way is None:
        buy = stock.purchase(line["ingredient_id"], bar_id)
        # It is there, but there is too little of it.
        some = _used(stock.find(line["ingredient_id"], bar_id, line["item_id"]))
        if some:
            left = amounts.left(stock.items[some[0]])
            return {"how": "not_enough", "item_id": some[0], "left": left, "buy": buy}
        return {"how": "missing", "buy": buy}
    past = [one for one in way.uses if stock.is_past(one)]
    more = {"past": past} if past else {}
    if way.swap:
        fetch = [vars(one) for one in way.fetch]
        return {"how": "swap", "use": way.swap, "item_id": way.item_id, "made": way.made, "fetch": fetch, **more}
    if way.fetch:
        return {"how": "fetch", "fetch": [vars(one) for one in way.fetch], "made": way.made, **more}
    if way.made:
        return {"how": "made", "made": way.made, **more}
    if line["item_id"] is not None and way.rule == "tree":
        return {"how": "other_bottle", "item_id": way.item_id, **more}
    return {"how": "there", **more} if past else None


def uses_ice(version: Record) -> bool:
    """Whether a recipe takes ice, in the glass or in the shaker. No line says so."""
    return version["ice"] != "none" or version["method"] in ICED_METHODS


def match(stock: Stock, version: Record, bar_id: str) -> Record:
    """How ready a version is at a bar: its state, what to buy, what to fetch, what stands in for what,
    which items in it are past their best, and each line."""
    lines = [*version["lines"], *version["garnish"]]
    ways, taken = _ways(stock, lines, bar_id, [amounts.needed(line) for line in lines])
    needed = [(line, way) for line, way in zip(lines, ways, strict=True) if not line["optional"]]
    if uses_ice(version):
        needed.append(({**catalog.LINE_DEFAULTS, "ingredient_id": ICE, "unit": None}, stock.find(ICE, bar_id)))
    buy = _to_buy(stock, [line for line, way in needed if way is None], bar_id, taken)
    fetch = _distinct(way.fetch for _, way in needed if way)
    shown = [_shown(line, way, stock, bar_id) for line, way in zip(lines, ways, strict=True)]
    swaps = [{"for": line["ingredient_id"], "use": way.swap} for line, way in needed if way and way.swap]
    # Every item in it, and whether it has to be there.
    uses: dict[str, bool] = {}
    for line, way in zip(lines, ways, strict=True):
        for item_id in way.uses if way else ():
            uses[item_id] = uses.get(item_id, False) or not line["optional"]
    return {
        "state": SHORT if buy else FETCH if fetch else SWAP if swaps else READY,
        "buy": buy,
        "fetch": [vars(one) for one in fetch],
        "swaps": [one for n, one in enumerate(swaps) if one not in swaps[:n]],
        "past": [one for one in uses if stock.is_past(one)],
        "uses": uses,
        "lines": shown[: len(version["lines"])],
        "garnish": shown[len(version["lines"]) :],
    }


def _to_buy(stock: Stock, missing: list[Record], bar_id: str, taken: Taken) -> list[str]:
    """The fewest things to buy for what is missing: one bag of lemons is both the juice and the twist."""
    wanted: dict[str, list[Record]] = {}
    for line in missing:
        wanted.setdefault(stock.purchase(line["ingredient_id"], bar_id), []).append(line)

    def met(line: Record, bought: frozenset[str]) -> bool:
        need = amounts.needed(line)
        return stock.find(line["ingredient_id"], bar_id, bought=bought, need=need, taken=taken) is not None

    for one in list(wanted):
        rest = frozenset(wanted) - {one}
        if rest and all(met(line, rest) for line in wanted[one]):
            del wanted[one]
    return list(wanted)


def poured_from(
    data: Data,
    lines: list[Record],
    bar_id: str,
    needs: list[float | None],
    before: Iterable[str] = (),
    today: date | None = None,
) -> list[str | None]:
    """Which item each line of a drink was poured from, for the log (SPEC §4, Pour).

    The same answer as the recipe gives. Where there isn't enough, it is what there is; and `before`
    are the items it was poured from according to the log, which it still is when it is corrected.
    """
    stock = Stock(data, bar_id, today)
    kept: list[Record] = []
    for line in lines:
        will_do = {line["ingredient_id"], *bars.swaps_for(data, line["ingredient_id"])}
        fits = (
            one
            for one in before
            if one in stock.items and will_do.intersection(stock.up(stock.items[one]["ingredient_id"]))
        )
        kept.append({**line, "item_id": line["item_id"] or next(fits, None)})
    ways, _ = _ways(stock, kept, bar_id, needs)
    found: list[str | None] = []
    for line, way in zip(kept, ways, strict=True):
        used = _used(way or stock.find(line["ingredient_id"], bar_id, line["item_id"], swaps=True))
        found.append(used[0] if used else None)
    return found


def plan(data: Data, wanted: Iterable[tuple[str, int]], bar_id: str, today: date | None = None) -> list[Record]:
    """What so many of some versions take together at a bar, and whether it is there (SPEC §7, For guests).

    `wanted` are versions and how many drinks of each. The lines of all of them are met as those of one
    recipe are, so two drinks that want the same bottle share what is left in it. Each ingredient is
    told once for each way it is met: how much of it in ml, how many of what isn't measured, by unit,
    and how it is met, as `_shown` says it; None when it is there.
    """
    stock = Stock(data, bar_id, today)
    lines: list[Record] = []
    needs: list[float | None] = []
    pours: list[tuple[float | None, str, float]] = []
    iced = False
    for version_id, servings in wanted:
        version = catalog.VERSIONS.get(version_id) or data["versions"][version_id]
        times = servings / version["serves"]
        iced = iced or uses_ice(version)
        for line in (*version["lines"], *version["garnish"]):
            lines.append(line)
            needs.append(None if (need := amounts.needed(line)) is None else need * times)
            pours.append((amounts.poured(line, times), line["unit"], (line["amount"] or 1) * times))
    if iced:
        lines.append({**catalog.LINE_DEFAULTS, "ingredient_id": ICE, "unit": None})
        needs.append(None)
        pours.append((None, "", 0))
    ways, _ = _ways(stock, lines, bar_id, needs)
    told: dict[Any, Record] = {}
    for line, way, (ml, unit, count) in zip(lines, ways, pours, strict=True):
        shown = _shown(line, way, stock, bar_id)
        how = None if shown is None or shown["how"] == "there" else shown
        # A bottle that is named is another thing than any bottle of it.
        met = (how["how"], how.get("item_id"), how.get("use"), how.get("made")) if how else None
        key = (line["ingredient_id"], line["item_id"], met)
        one = told.setdefault(
            key,
            {"ingredient_id": line["ingredient_id"], "item_id": line["item_id"], "ml": None, "units": {}, "optional": True, "state": how},
        )
        one["optional"] = one["optional"] and line["optional"]
        if ml is not None:
            one["ml"] = (one["ml"] or 0) + ml
        elif unit:
            one["units"][unit] = one["units"].get(unit, 0) + count
    for one in told.values():
        one["ml"] = None if one["ml"] is None else round(one["ml"], 2)
        one["units"] = {unit: round(count, 2) for unit, count in one["units"].items()}
    return list(told.values())


def can_serve(data: Data, matches: Record, item_id: str) -> bool:
    """Whether something served as it is can be had: this one, or the same thing at another bar in use."""
    what = bars.thing(data["items"][item_id])
    return any(
        on_hand(one) and one["bar_id"] in (None, *matches["bars"]) and bars.thing(one) == what
        for one in data["items"].values()
    )


def rank(found: Record) -> tuple[int, int]:
    """Sorts the most ready first."""
    return STATES.index(found["state"]), len(found["buy"])


# --- Everything -------------------------------------------------------------


def _served(stock: Stock, bar_id: str) -> list[Record]:
    """What is served as it is (SPEC §4a): here, or at another bar when there is none of it here."""
    items = [i for i in stock.items.values() if i["serve"] and i["ingredient_id"] != WATER and on_hand(i)]
    here = [i for i in items if i["bar_id"] in (bar_id, None)]
    known = {bars.thing(i) for i in here}
    others = [i for i in items if i["bar_id"] in stock.bars and i["bar_id"] != bar_id]
    there = [i for i in others if bars.thing(i) not in known]

    def entry(item: Record, state: str) -> Record:
        kind = bars.ingredient(stock.data, item["ingredient_id"])["kind"]
        return {
            "group": group_of(kind),
            "item_id": item["id"],
            "state": state,
            "bar_id": item["bar_id"] if state == FETCH else None,
        }

    entries = [entry(i, READY) for i in here] + [entry(i, FETCH) for i in there]
    # A glass of tap water is always there, unless the staple is marked out.
    if (way := stock.find(WATER, bar_id)) and not way.fetch:
        entries.append({"group": "soft", "item_id": None, "state": READY, "bar_id": None})
    return entries


def _buy_next(stock: Stock, versions: dict[str, Record], found_at_one: dict[str, Record], wanted: set[str]) -> list[Record]:
    """What one purchase would open up, the most first; what is on the Want to make list before that.

    One bar's matches will do: what is missing is what no bar in use has, so it is the same at all.
    """
    lacks = {vid: buy[0] for vid in versions if len(buy := found_at_one[vid]["buy"]) == 1}
    away = [i for i in stock.items.values() if i["bar_id"] not in (None, *stock.bars) and on_hand(i)]
    found = []
    for one in dict.fromkeys(lacks.values()):
        # A London dry also opens what asks for any gin.
        opens = [vid for vid, buy in lacks.items() if buy in stock.up(one)]
        drinks = list(dict.fromkeys(versions[vid]["drink_id"] for vid in opens))
        found.append(
            {
                "ingredient_id": one,
                "versions": opens,
                "wanted": [drink_id for drink_id in drinks if drink_id in wanted],
                "away": [
                    {"item_id": i["id"], "bar_id": i["bar_id"]} for i in away if one in stock.up(i["ingredient_id"])
                ],
            }
        )
    return sorted(found, key=lambda one: (not one["wanted"], -len(one["versions"])))


# How many drinks to name for something that wants using.
FIRST_DRINKS = 3


def _use_first(stock: Stock, versions: dict[str, Record], matched: dict[str, Record], bar_id: str) -> list[Record]:
    """What is close to past its best at a bar, the soonest first, and what to make with it (SPEC §7c)."""
    close = {
        item["id"]: stock.fresh[item["id"]]["until"]
        for item in stock.items.values()
        if item["bar_id"] in (bar_id, None)
        and not item["not_first"]
        and stock.fresh.get(item["id"], {}).get("state") == fresh.CLOSE
    }
    if not close:
        return []
    found: dict[str, dict[str, tuple[Any, Record]]] = {one: {} for one in close}
    for version_id, version in versions.items():
        match = matched[version_id]
        if match["state"] == SHORT:
            continue
        for item_id in (used := close.keys() & match["uses"].keys()):
            # Now before after a fetch, two things used up before one, and in it before beside it.
            order = (match["state"] == FETCH, -len(used), not match["uses"][item_id], STATES.index(match["state"]))
            drinks, drink_id = found[item_id], version["drink_id"]
            if drink_id not in drinks or order < drinks[drink_id][0]:
                drinks[drink_id] = (order, {"drink_id": drink_id, "version_id": version_id, "state": match["state"]})
    return [
        {
            "item_id": item_id,
            "drinks": [one for _, one in sorted(found[item_id].values(), key=lambda pair: pair[0])[:FIRST_DRINKS]],
        }
        for item_id in sorted(close, key=lambda one: close[one])
    ]


def _used_up(stock: Stock) -> list[Record]:
    """What is out at a bar in use, and which other bars have it."""
    found = []
    for item in stock.items.values():
        if on_hand(item) or (place := item["bar_id"]) not in (None, *stock.bars):
            continue
        others = [bar for bar in (*stock.bars, None) if bar != place]
        there = [(bar, stock.item_for(item["ingredient_id"], bar)) for bar in others]
        found.append(
            {
                "item_id": item["id"],
                "elsewhere": [{"item_id": one, "bar_id": bar} for bar, one in there if one is not None],
            }
        )
    return found


def _batches(stock: Stock, bar_id: str) -> dict[str, Record]:
    """For each batch at a bar with something left: whether what is added when it is served is there (SPEC §7d)."""
    return {
        batch["id"]: match(stock, bottling.to_add(batch), bar_id)
        for batch in stock.data["batches"].values()
        if batch["left"] and batch["bar_id"] in (bar_id, None)
    }


def _bottled(data: Data, batches: dict[str, Record]) -> list[Record]:
    """The batches one can be served from now, the oldest first. Not one whose version is deleted: there is
    nothing to say about it to anybody who asks for a drink."""
    can = [data["batches"][one] for one, found in batches.items() if found["state"] in (READY, SWAP)]
    return [
        {"batch_id": one["id"], "drink_id": one["drink_id"], "version_id": one["version_id"]}
        for one in sorted(can, key=lambda one: one["made_on"])
        if one["version_id"] is not None
    ]


def bottle(matches: Record, bar_id: str, **what: str) -> Record | None:
    """The batch to pour a drink from at a bar, by `drink_id` or `version_id` (SPEC §7d)."""
    (key, value), *_ = what.items()
    return next((one for one in matches["bars"][bar_id]["bottled"] if one[key] == value), None)


def matches(data: Data, today: date | None = None) -> Record:
    """Everything the panel and the sensors ask, for every bar in use.

    - `bars`, by bar: `versions` (each one's match), `drinks` (each one's most ready version, the
      house version on a tie), `served` (what is served as it is) and `first` (what to use first).
    - `drinks`: how ready each drink is at its best, and at which bars, with which version.
    - `buy_next`, and `out` (what is used up).
    - `batches`: until when each batch keeps. Whether one can be served is in its bar's own `batches`, and
      those that can are in its `bottled`. `drinks` is about recipes alone: can_make.places knows both.

    A drink the user has hidden has its matches, for its own page, but is in none of the lists.
    """
    stock = Stock(data, today=today)
    versions = {**catalog.VERSIONS, **data["versions"]}
    of_drink: dict[str, list[str]] = {}
    for version_id, version in versions.items():
        of_drink.setdefault(version["drink_id"], []).append(version_id)
    hidden: set[str] = set()
    for drink_id, own in of_drink.items():
        drink = {**(catalog.DRINKS.get(drink_id) or data["drinks"][drink_id]), **data["drink_overrides"].get(drink_id, {})}
        if drink.get("hidden"):
            hidden.add(drink_id)
        if (house := drink.get("house_version_id")) in own:
            own.sort(key=lambda one, house=house: one != house)

    shown = {vid: version for vid, version in versions.items() if version["drink_id"] not in hidden}
    by_bar: dict[str, Record] = {}
    for bar_id in stock.bars:
        found = {version_id: match(stock, version, bar_id) for version_id, version in versions.items()}
        best = {drink_id: min(own, key=lambda one: rank(found[one])) for drink_id, own in of_drink.items()}
        first = _use_first(stock, shown, found, bar_id)
        batches = _batches(stock, bar_id)
        for one in (*found.values(), *batches.values()):
            del one["uses"]  # only for this, and far too much to send
        by_bar[bar_id] = {"versions": found, "drinks": best, "served": _served(stock, bar_id), "first": first, "batches": batches, "bottled": _bottled(data, batches)}

    drinks: dict[str, Record] = {}
    for drink_id in of_drink:
        at = {bar_id: one["versions"][one["drinks"][drink_id]] for bar_id, one in by_bar.items()}
        top = min(at.values(), key=rank)
        drinks[drink_id] = {
            "state": top["state"],
            "short": len(top["buy"]),
            "hidden": drink_id in hidden,
            "at": [
                {"bar_id": bar_id, "version_id": by_bar[bar_id]["drinks"][drink_id]}
                for bar_id, one in at.items()
                if rank(one) == rank(top)
            ],
        }

    wanted = {one["drink_id"] for one in data["wants"].values() if one["drink_id"] and not one["done_on"]}
    return {
        "bars": by_bar,
        "drinks": drinks,
        "buy_next": _buy_next(stock, shown, by_bar[stock.bars[0]]["versions"], wanted),
        "out": _used_up(stock),
        "batches": {
            one["id"]: bottling.freshness(data, one, today) for one in data["batches"].values() if today and one["left"]
        },
    }
