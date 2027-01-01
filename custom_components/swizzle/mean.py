"""Which drink, bar or item is meant, for the actions and for Assist (SPEC §8b).

Whoever calls decides what to say. A change that could mean more than one thing is never guessed.
"""

from __future__ import annotations

from collections.abc import Iterable

from . import bars, find
from .find import Words
from .matching import READY, SWAP
from .naming import Names
from .records import Data, Record


class Several(Exception):
    """It could be any of these, and only whoever asked knows which."""

    def __init__(self, bars_: list[str | None] | None = None, named: list[str] | None = None) -> None:
        super().__init__()
        self.bars = bars_ or []  # the same thing at these (None: what all bars share)
        self.named = named or []  # or things by these names; one name when they can't be told apart


def in_use(data: Data) -> list[str]:
    return [bar["id"] for bar in data["bars"].values() if not bar["away"]]


def the_bars(data: Data, words: Words, said: str, worst: int = find.LOOSELY) -> list[str]:
    """The bars a name or an id could mean, also those put away."""
    return [said] if said in data["bars"] else words.find(said, find.bar_names(data), worst)


def the_drinks(data: Data, words: Words, language: str, said: str, worst: int = find.LOOSELY) -> list[str]:
    named = find.drinks(data, language)
    return [said] if any(said == one for one, _ in named) else words.find(said, named, worst)


def the_recipes(data: Data, words: Words, language: str, said: str) -> list[tuple[str, str | None]]:
    """The drinks a name could mean, each with its version when it is that one's name. A drink called just that
    goes first, and a name that several versions have, such as "Classic", says nothing."""
    if close := the_drinks(data, words, language, said, find.ALIKE):
        return [(one, None) for one in close]
    if len(own := words.find(said, find.own_names(data, language), find.ALIKE)) == 1:
        return [*own]
    return [(one, None) for one in the_drinks(data, words, language, said)]


def the_versions(data: Data, words: Words, language: str, drink_id: str, said: str) -> list[str]:
    named = find.versions(data, language, drink_id)
    return [said] if any(said == one for one, _ in named) else words.find(said, named, find.ALIKE)


def places_to_make(data: Data, matches: Record, version_id: str) -> list[str]:
    """The bars where a drink that was made could have been: the only one in use, else where it is
    ready, else any."""
    used = in_use(data)
    ready = [one for one in used if matches["bars"][one]["versions"][version_id]["state"] in (READY, SWAP)]
    return used if len(used) == 1 else ready or used


class Things:
    """What a name could mean among the ingredients, the well-known brands and the items."""

    def __init__(self, data: Data, words: Words, language: str, said: str, worst: int = find.LOOSELY) -> None:
        self.data = data
        self.names = Names(data, language)
        self.ingredients: list[str] = []
        self.brand: str | None = None  # "Cointreau": only a bottle that says so, or doesn't say, is one
        self._items: set[str] = set()
        if said in data["items"]:
            self._items = {said}
            return
        kinds = find.ingredients(data, language)
        if any(said == one for one, _ in kinds):
            self.ingredients = [said]
            return
        items = find.items(data, language, data["items"].values())
        named: list[tuple[tuple[str, ...], list[str]]] = [
            *((("ingredient", one), names) for one, names in kinds),
            *((("brand", *one), names) for one, names in find.brands(data)),
            *((("item", one), names) for one, names in items),
        ]
        hits = words.find(said, named, worst)
        self.ingredients = [one[1] for one in hits if one[0] == "ingredient"]
        self._items = {one[1] for one in hits if one[0] == "item"}
        brands = [one for one in hits if one[0] == "brand"]
        if brands and not self.ingredients:
            self.ingredients = list(dict.fromkeys(one[1] for one in brands))
            self.brand = brands[0][2] if len(brands) == 1 else said
            # "Angostura" is also on the bottle called Angostura aromatic bitters.
            spoken = words.split(said)
            self._items |= {one for one, names in items if any(words.closeness(spoken, name) is not None for name in names)}

    def __bool__(self) -> bool:
        return bool(self.ingredients or self._items)

    @property
    def only(self) -> str | None:
        """The ingredient, when it can only be one."""
        return self.ingredients[0] if len(self.ingredients) == 1 else None

    def items(self, places: Iterable[str | None]) -> list[Record]:
        """The items it could be in these places (None: shared)."""
        places, wanted = set(places), set(self.ingredients)

        def is_one(item: Record) -> bool:
            if item["id"] in self._items:
                return True
            if self.brand and (item["label"] or item["producer"]):
                return False
            return not wanted.isdisjoint(bars.line_up(self.data, item["ingredient_id"]))

        return [item for item in self.data["items"].values() if item["bar_id"] in places and is_one(item)]


def the_one(names: Names, words: Words, said: str, items: list[Record]) -> Record:
    """The one item that is meant, or Several.

    An item whose own name is just what was said goes before the others: gin that is called Gin, and
    not every bottle of it. Otherwise nobody could answer which one they mean.
    """
    exact = [one for one in items if names.item(one) == said or words.split(names.item(one)) == words.split(said)]
    alike = [one for one in items if words.closeness(words.split(said), names.item(one)) == find.ALIKE]
    items = exact or alike or items
    if len(items) == 1:
        return items[0]
    named = list(dict.fromkeys(names.item(one) for one in items))
    places = list(dict.fromkeys(one["bar_id"] for one in items))
    if len(named) > 1:
        raise Several(named=named)
    if len(places) > 1:
        raise Several(bars_=places)
    raise Several(named=named)
