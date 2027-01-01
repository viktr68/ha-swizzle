"""Finding what somebody means by a name: said to Assist, or written in an action (SPEC §8b).

Words are compared whole, and nothing is guessed: a wrong match is worse than none. The closest names
win, so "gin" is gin and not every bottle of it, and "Chartreuse" is both of them.
"""

from __future__ import annotations

from collections.abc import Iterable
from typing import Any
import unicodedata

from . import bars, catalog, recipes
from .naming import Names
from .records import Data, Record

_LETTERS = str.maketrans({"ø": "o", "æ": "ae", "ß": "ss", "œ": "oe"})
_APOSTROPHES = str.maketrans("", "", "'’‘`")
# Said or not, spelled out or not: "Gin & Tonic", "gin och tonic", "gin tonic".
_AND = frozenset({"and", "och", "n"})
# How close a name is, the closest first.
EXACT, ALIKE, WITHIN, LOOSELY = range(4)


def key_words(text: str) -> list[str]:
    """The words of a name to compare: no case, accents or punctuation."""
    plain = unicodedata.normalize("NFKD", text.casefold().translate(_LETTERS).translate(_APOSTROPHES))
    kept = "".join(c if c.isalnum() else " " for c in plain if not unicodedata.combining(c))
    words = kept.split()
    return [word for word in words if word not in _AND] or words


class Words:
    """One language's way of saying names, from "words" in assist_responses/<lang>.json.

    - `lead`: dropped from the front ("the", "any") and `tail` from the end ("bar"), but only when the
      whole phrase matches nothing.
    - `endings`: plural and definite endings that a word may carry: "limes", "limen".
    - `same`: another way to write a word: "whisky" and "whiskey".
    """

    def __init__(self, table: dict[str, Any] | None = None) -> None:
        table = table or {}

        def plain(words: Iterable[str]) -> set[str]:
            return {one for word in words for one in key_words(word)}

        self.lead = plain(table.get("lead", ()))
        self.tail = plain(table.get("tail", ()))
        self.endings = sorted(plain(table.get("endings", ())), key=len, reverse=True)
        self.same = {key_words(k)[0]: key_words(v)[0] for k, v in table.get("same", {}).items()}

    def split(self, text: str) -> list[str]:
        return [self.same.get(word, word) for word in key_words(text)]

    def forms(self, word: str) -> set[str]:
        """A word, and what is left of it without an ending. Three letters stay at least."""
        cut = {word[: -len(end)] for end in self.endings if word.endswith(end) and len(word) - len(end) >= 3}
        return {word, *cut}

    def alike(self, one: str, other: str) -> bool:
        return not self.forms(one).isdisjoint(self.forms(other))

    def closeness(self, spoken: list[str], name: str) -> int | None:
        words = self.split(name)
        if spoken == words:
            return EXACT
        every = all(any(self.alike(one, word) for word in words) for one in spoken)
        if every and all(any(self.alike(one, word) for one in spoken) for word in words):
            return ALIKE
        if all(one in words for one in spoken):
            return WITHIN
        return LOOSELY if every else None

    def find[Id](self, phrase: str, named: Iterable[tuple[Id, list[str]]], worst: int = LOOSELY) -> list[Id]:
        """The ids whose names are closest to what was said; several when they are as close."""
        named = list(named)

        def closest(spoken: list[str]) -> list[Id]:
            if not spoken:
                return []
            found: dict[int, list[Id]] = {}
            for one, names in named:
                ranks = [rank for name in names if (rank := self.closeness(spoken, name)) is not None]
                if ranks and min(ranks) <= worst:
                    found.setdefault(min(ranks), []).append(one)
            return found[min(found)] if found else []

        spoken = self.split(phrase)
        if hits := closest(spoken):
            return hits
        trimmed = list(spoken)
        while trimmed and trimmed[0] in self.lead:
            trimmed.pop(0)
        if trimmed != spoken and (hits := closest(trimmed)):
            return hits
        while trimmed and trimmed[-1] in self.tail:
            trimmed.pop()
        return closest(trimmed)


# --- The names things go by: in the language asked in, in English, and on the bottle ---


def _both(data: Data, language: str) -> tuple[Names, Names]:
    return Names(data, language), Names(data, "en")


def ingredients(data: Data, language: str) -> list[tuple[str, list[str]]]:
    tables = _both(data, language)
    everything = (*catalog.INGREDIENTS, *data["ingredients"])
    return [(one, [n for t in tables for n in (t.ingredient(one), t.one(one))]) for one in everything]


def brands(data: Data) -> list[tuple[tuple[str, str], list[str]]]:
    """The well-known names on bottles, each with the ingredient it is one of: ("triple_sec", "Cointreau")."""
    everything = (*catalog.INGREDIENTS.values(), *data["ingredients"].values())
    return [((one["id"], alias), [alias]) for one in everything for alias in one.get("aliases") or ()]


def drinks(data: Data, language: str) -> list[tuple[str, list[str]]]:
    tables = _both(data, language)
    everything = (*catalog.DRINKS.values(), *data["drinks"].values())
    return [(one["id"], [*(t.drink(one["id"]) for t in tables), *one["aliases"]]) for one in everything]


def versions(data: Data, language: str, drink_id: str) -> list[tuple[str, list[str]]]:
    tables = _both(data, language)
    return [(one["id"], [t.version(one) for t in tables]) for one in recipes.versions_of(data, drink_id)]


def own_names(data: Data, language: str) -> list[tuple[tuple[str, str], list[str]]]:
    """Every version by its own name, alone and with its drink's: "Grand Old Fashioned", "Perfect Manhattan"."""
    tables = _both(data, language)
    return [
        ((drink_id, one["id"]), [n for t in tables for own in (t.version(one),) for n in (own, f"{own} {t.drink(drink_id)}")])
        for drink_id in (*catalog.DRINKS, *data["drinks"])
        for one in recipes.versions_of(data, drink_id)
    ]


def items(data: Data, language: str, some: Iterable[Record]) -> list[tuple[str, list[str]]]:
    """Items by their label, alone, with who makes it, and with what it is: "Tanqueray", "Tanqueray gin"."""
    found = []
    for item in some:
        labels = [name for name in (item["label"], item["producer"]) if name]
        styles = [t.ingredient(one) for t in _both(data, language) for one in bars.line_up(data, item["ingredient_id"])]
        whole = " ".join(labels)
        found.append((item["id"], [*labels, *([whole, *(f"{whole} {style}" for style in styles)] if labels else [])]))
    return found


def bar_names(data: Data) -> list[tuple[str, list[str]]]:
    return [(bar["id"], [bar["name"]]) for bar in data["bars"].values()]
