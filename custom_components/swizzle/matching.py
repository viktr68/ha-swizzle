"""What can be made from what is in the bars, and what one purchase would add (SPEC §5).

The one place that answers it: the panel, the sensors and the actions all read `matches()`. Like
`bars.py`, plain functions on the store's data. Nothing here changes anything.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from typing import Any

from . import bars, catalog
from .records import Data, Record

# A version's state at a bar, the best first. "swap" (rule 5) comes with the substitutes, in Phase 6.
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


def on_hand(item: Record) -> bool:
    """Whether an item counts. A spare does, also when the open bottle is out: it only needs opening.

    Amounts (Phase 4) belong in `Stock.find`, which knows what the recipe needs. A date that has
    passed never stops an item from counting (Phase 6 adds the flag).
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


class Stock:
    """What is in the bars that are in use, looked up by ingredient."""

    def __init__(self, data: Data) -> None:
        self.data = data
        self.items: dict[str, Record] = data["items"]
        self.bars = [bar["id"] for bar in data["bars"].values() if not bar["away"]]
        self._up: dict[str, tuple[str, ...]] = {}
        self._memo: dict[tuple[str, str], Way | None] = {}

        # What can be made, under everything it is a kind of: a line can ask for any of those.
        self._makes: dict[str, list[str]] = {}
        for ingredient in (*catalog.INGREDIENTS.values(), *data["ingredients"].values()):
            if ingredient.get("from"):
                for above in self.up(ingredient["id"]):
                    self._makes.setdefault(above, []).append(ingredient["id"])
        for asked, makes in self._makes.items():
            makes.sort(key=lambda one: self.up(one).index(asked))  # the closest first

        # By bar (None: shared), the best item for every ingredient it is, or is a kind of.
        self._at: dict[str | None, dict[str, str]] = {None: {}, **{bar: {} for bar in self.bars}}
        self._marked_out: dict[str | None, set[str]] = {place: set() for place in self._at}
        for item in sorted(self.items.values(), key=lambda one: one["status"] != "have"):
            if (place := item["bar_id"]) not in self._at:
                continue  # its bar is put away
            if not on_hand(item):
                self._marked_out[place].add(item["ingredient_id"])
                continue
            for asked in self.up(item["ingredient_id"]):
                self._at[place].setdefault(asked, item["id"])

    def up(self, ingredient_id: str) -> tuple[str, ...]:
        """What an ingredient counts as: itself and what is above it in the tree.

        It ends at a flavoured one: a citrus vodka is no vodka to a recipe that just says vodka.
        """
        if ingredient_id not in self._up:
            line = bars.line_up(self.data, ingredient_id)
            ends = (n for n, one in enumerate(line, 1) if bars.ingredient(self.data, one).get("flavoured"))
            self._up[ingredient_id] = tuple(line[: next(ends, None)])
        return self._up[ingredient_id]

    def item_for(self, ingredient_id: str, place: str | None) -> str | None:
        """An item in one place (None: shared) that is this ingredient or a kind of it."""
        return self._at[place].get(ingredient_id)

    def assumed(self, ingredient_id: str, bar_id: str) -> bool:
        """Whether it is a staple that isn't marked out, at this bar or for all of them."""
        return bool(bars.ingredient(self.data, ingredient_id).get("staple")) and not (
            ingredient_id in self._marked_out[bar_id] or ingredient_id in self._marked_out[None]
        )

    def _is_at(self, item_id: str, place: str | None) -> bool:
        item = self.items.get(item_id)
        return item is not None and item["bar_id"] == place and on_hand(item)

    def find(
        self,
        ingredient_id: str,
        bar_id: str,
        item_id: str | None = None,
        bought: frozenset[str] = frozenset(),
    ) -> Way | None:
        """How a line asking for this is met at this bar, or None when no bar in use has it.

        `item_id` is the bottle the line names. `bought` are ingredients to take as on hand here.
        """
        if item_id is None and not bought:
            key = (ingredient_id, bar_id)
            if key not in self._memo:
                self._memo[key] = self._find(ingredient_id, bar_id, None, bought, frozenset())
            return self._memo[key]
        return self._find(ingredient_id, bar_id, item_id, bought, frozenset())

    def _find(
        self, ingredient_id: str, bar_id: str, item_id: str | None, bought: frozenset[str], making: frozenset[str]
    ) -> Way | None:
        # 1. The bottle it names.
        if item_id is not None and (self._is_at(item_id, bar_id) or self._is_at(item_id, None)):
            return Way("bottle", item_id)
        # 2. The tree.
        if (found := self.item_for(ingredient_id, bar_id) or self.item_for(ingredient_id, None)) is not None:
            return Way("tree", found)
        if any(ingredient_id in self.up(one) for one in bought):
            return Way("tree")
        # 3. Made from something here.
        made = self._make(ingredient_id, bar_id, bought, making)
        if made is not None and not made.fetch:
            return made
        # 4. A staple.
        if self.assumed(ingredient_id, bar_id):
            return Way("staple")
        # 5. A swap the user allowed: Phase 6.

        # Not met here. At another bar in use?
        others = [bar for bar in self.bars if bar != bar_id]
        for other in others:
            if item_id is not None and self._is_at(item_id, other):
                return Way("bottle", fetch=(Fetch(ingredient_id, item_id, other),))
        for other in others:
            if (found := self.item_for(ingredient_id, other)) is not None:
                return Way("tree", fetch=(Fetch(ingredient_id, found, other),))
        for other in others:
            if self.assumed(ingredient_id, other):
                return Way("staple", fetch=(Fetch(ingredient_id, None, other),))
        return made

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
            way = Way("made", made=made, fetch=_distinct(part.fetch for part in parts if part))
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


def _shown(line: Record, way: Way | None, stock: Stock, bar_id: str) -> Record | None:
    """What there is to say about a line. Nothing, when it is simply there."""
    if way is None:
        return {"how": "missing", "buy": stock.purchase(line["ingredient_id"], bar_id)}
    if way.fetch:
        return {"how": "fetch", "fetch": [vars(one) for one in way.fetch], "made": way.made}
    if way.made:
        return {"how": "made", "made": way.made}
    if line["item_id"] is not None and way.rule == "tree":
        return {"how": "other_bottle", "item_id": way.item_id}
    return None


def uses_ice(version: Record) -> bool:
    """Whether a recipe takes ice, in the glass or in the shaker. No line says so."""
    return version["ice"] != "none" or version["method"] in ICED_METHODS


def match(stock: Stock, version: Record, bar_id: str) -> Record:
    """How ready a version is at a bar: its state, what to buy, what to fetch, and each line."""
    needed: list[tuple[str, str | None]] = [
        (line["ingredient_id"], line["item_id"])
        for line in (*version["lines"], *version["garnish"])
        if not line["optional"]
    ]
    if uses_ice(version):
        needed.append((ICE, None))
    ways = [(one, stock.find(one[0], bar_id, one[1])) for one in needed]
    missing = [ingredient_id for (ingredient_id, _), way in ways if way is None]
    buy = _to_buy(stock, missing, bar_id)
    fetch = _distinct(way.fetch for _, way in ways if way)

    def lines(part: str) -> list[Record | None]:
        return [
            _shown(line, stock.find(line["ingredient_id"], bar_id, line["item_id"]), stock, bar_id)
            for line in version[part]
        ]

    return {
        "state": SHORT if buy else FETCH if fetch else READY,
        "buy": buy,
        "fetch": [vars(one) for one in fetch],
        "lines": lines("lines"),
        "garnish": lines("garnish"),
    }


def _to_buy(stock: Stock, missing: list[str], bar_id: str) -> list[str]:
    """The fewest things to buy for what is missing: one bag of lemons is both the juice and the twist."""
    wanted: dict[str, list[str]] = {}
    for ingredient_id in missing:
        wanted.setdefault(stock.purchase(ingredient_id, bar_id), []).append(ingredient_id)
    for one in list(wanted):
        rest = frozenset(wanted) - {one}
        if rest and all(stock.find(line, bar_id, bought=rest) for line in wanted[one]):
            del wanted[one]
    return list(wanted)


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
            "group": _GROUP_OF_KIND.get(kind, "other"),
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


def matches(data: Data) -> Record:
    """Everything the panel and the sensors ask, for every bar in use.

    - `bars`, by bar: `versions` (each one's match), `drinks` (each one's most ready version, the
      house version on a tie) and `served` (what is served as it is).
    - `drinks`: how ready each drink is at its best, and at which bars, with which version.
    - `buy_next`, and `out` (what is used up).

    A drink the user has hidden has its matches, for its own page, but is in none of the lists.
    """
    stock = Stock(data)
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

    by_bar: dict[str, Record] = {}
    for bar_id in stock.bars:
        found = {version_id: match(stock, version, bar_id) for version_id, version in versions.items()}
        best = {drink_id: min(own, key=lambda one: rank(found[one])) for drink_id, own in of_drink.items()}
        by_bar[bar_id] = {"versions": found, "drinks": best, "served": _served(stock, bar_id)}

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

    shown = {vid: version for vid, version in versions.items() if version["drink_id"] not in hidden}
    wanted = {one["drink_id"] for one in data["wants"].values() if one["drink_id"] and not one["done_on"]}
    return {
        "bars": by_bar,
        "drinks": drinks,
        "buy_next": _buy_next(stock, shown, by_bar[stock.bars[0]]["versions"], wanted),
        "out": _used_up(stock),
    }
