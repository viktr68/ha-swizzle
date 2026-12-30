"""What Swizzle says: the texts in assist_responses/<lang>.json, and a recipe in a few sentences.

The panel has its own steps, one to a row (frontend/src/recipes.ts). Read aloud they would be long, so
this is shorter: what goes in, what to do with it, the glass and the garnish (SPEC §8b).
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.util.hass_dict import HassKey

from . import amounts, bars, strength
from .const import DOMAIN
from .find import Words
from .messages import SwizzleError
from .naming import Names
from .records import Data, Record

DATA_TEXTS: HassKey[dict[str, dict[str, Any]]] = HassKey(f"{DOMAIN}_texts")
_DIR = Path(__file__).parent / "assist_responses"
ENGLISH = "en"
# How many names one sentence holds before "and 9 more".
MOST = 5
# The parts of something: one slice of "lemon", not of "lemons".
_PARTS = frozenset({"slice", "wedge", "twist", "leaf", "sprig"})
_POURED = frozenset({"build", "muddle", "heat"})
_MEASURES = {"ml": 1, "cl": 10, "oz": 30}
_FRACTIONS = ((1 / 8, "⅛"), (1 / 4, "¼"), (1 / 3, "⅓"), (1 / 2, "½"), (2 / 3, "⅔"), (3 / 4, "¾"))


def _load() -> dict[str, dict[str, Any]]:
    """Each language's texts, with why something is refused from translations/<lang>.json."""

    def read(path: Path) -> dict[str, Any]:
        return json.loads(path.read_text(encoding="utf-8"))

    return {
        path.stem: {
            **read(path),
            "errors": {key: one["message"] for key, one in read(_DIR.parent / "translations" / path.name)["exceptions"].items()},
        }
        for path in sorted(_DIR.glob("*.json"))
    }


async def async_load(hass: HomeAssistant) -> None:
    """Read the texts once, outside the event loop."""
    if DATA_TEXTS not in hass.data:
        hass.data[DATA_TEXTS] = await hass.async_add_executor_job(_load)


class Texts:
    """One language's texts. A language Swizzle doesn't have, and a text it lacks, are English."""

    def __init__(self, tables: dict[str, dict[str, Any]], language: str | None) -> None:
        tag = (language or ENGLISH).replace("_", "-").lower()
        self.language = next((one for one in (tag, tag.split("-")[0]) if one in tables), ENGLISH)
        self.table = {**tables[ENGLISH], **tables[self.language]}
        self.words = Words(self.table["words"])
        self.place_words: list[str] = self.table["words"]["place"]

    def __call__(self, key: str, **values: Any) -> str:
        return self.table[key].format(**values)

    def error(self, err: SwizzleError) -> str:
        """Why it was refused."""
        return self.table["errors"][err.key].format(**err.placeholders)

    def join(self, names: list[str], word: str = "and") -> str:
        if len(names) < 2:
            return "".join(names)
        return self.table["list_sep"].join(names[:-1]) + self.table[f"list_{word}"] + names[-1]

    def some(self, names: list[str]) -> str:
        """As many names as somebody can take in, then how many more there are."""
        if len(names) > MOST + 1:
            names = [*names[:MOST], self("more", n=len(names) - MOST)]
        return self.join(names)

    def number(self, n: float, unit: str) -> str:
        """As it is read off a bar measure: 22.5 ml, but ¾ oz."""
        if unit not in ("ml", "cl"):
            whole = int(n)
            sign = next((sign for value, sign in _FRACTIONS if abs(n - whole - value) < 0.004), None)
            if sign:
                return f"{whole or ''}{sign}"
        return f"{round(n, 2):g}".replace(".", self.table["decimal"])


def texts(hass: HomeAssistant, language: str | None) -> Texts:
    return Texts(hass.data[DATA_TEXTS], language)


def capital(text: str) -> str:
    return text[:1].upper() + text[1:]


def shown(amount: float | None, unit: str, to: str) -> tuple[float | None, str]:
    """An amount as this household measures it: the same rule as `shown` in frontend/src/units.ts."""
    if amount is None or unit not in _MEASURES or unit == to:
        return amount, unit
    ml = amount * _MEASURES[unit]
    if "oz" not in (unit, to):
        return round(ml / _MEASURES[to], 4), to
    step = _MEASURES["oz"] / 4 if to == "oz" else 2.5
    return round(max(1, int(ml / step + 0.5)) * step / _MEASURES[to], 4), to


def line_text(t: Texts, names: Names, line: Record, to: str) -> str:
    """One line of a recipe: "30 ml gin", "2 dashes orange bitters", "1 lemon twist"."""
    amount, unit = shown(line["amount"], line["unit"], to)
    one = unit in _PARTS or (unit == "piece" and (amount or 1) <= 1)
    ingredient_id = line["ingredient_id"]
    name = names.inline(ingredient_id, names.one(ingredient_id) if one else names.ingredient(ingredient_id))
    text = t.table["units"][unit]
    if isinstance(text, list):
        text = text[0 if amount is None or amount <= 1 else 1]
    return text.format(n="" if amount is None else t.number(amount, unit), name=name)


def recipe(t: Texts, data: Data, version: Record, to: str) -> str:
    """How to make it, in a few sentences: the amounts, what to do, the glass and the garnish."""
    names = Names(data, t.language)
    lines = version["lines"]
    method, ice = version["method"], version["ice"]

    def put(line: Record) -> str:
        text = line_text(t, names, line, to)
        return t("optional", name=text) if line["optional"] else text

    def say(key: str, some: list[Record], *, plain: bool = False) -> list[str]:
        if not some:
            return []
        said = [names.inline(one["ingredient_id"]) if plain else put(one) for one in some]
        return [t(key, list=t.join(said))]

    def how(key: str) -> list[Record]:
        return [one for one in lines if one["how"] == key]

    apart = {"float", "rim", "drop", "beside"}
    rinse = [one for one in lines if one["unit"] == "rinse"]
    # What has bubbles isn't shaken or stirred with ice. Built in the glass, only what fills it goes last.
    top = [one for one in lines if strength.is_top(data, one) and (one["unit"] == amounts.TOP_UP or method not in _POURED)]
    main = [one for one in lines if one["how"] not in apart and one not in rinse and one not in top]
    foams = any(bars.inherited(data, one["ingredient_id"], "foams") for one in main)

    if method == "build" and version["serves"] > 1:
        do = "bowl"
    elif method in ("shake", "stir", "throw"):
        do = f"{method}_{ice}"
    elif method in ("build", "muddle"):
        do = f"build_{ice}"
    else:
        do = method

    said = [capital(t("recipe_lines", list=t.join([put(one) for one in main])))] if main else []
    said += say("rim", [*how("rim"), *(one for one in version["garnish"] if one["how"] == "rim")], plain=True)
    said += say("rinse", rinse)
    if method != "blend":
        said += say("muddle", how("muddle"), plain=True)
    if method == "shake" and foams:
        said.append(t("dry_shake"))
    if main:
        said.append(t(do))
    said += say("top_up", top) + say("float", how("float")) + say("drop", how("drop")) + say("beside", how("beside"))
    said.append(t("glass", glass=names.glass(version)))
    said += say("garnish", [{**one, "optional": False} for one in version["garnish"] if one["how"] != "rim"])
    if version["serves"] > 1:
        said.append(t("recipe_serves", n=version["serves"]))
    return " ".join(said)


def facts(t: Texts, data: Data, lines: list[Record], to: str) -> list[dict[str, Any]]:
    """The lines of a recipe for an automation: as they were written, and as this household says them."""
    names = Names(data, t.language)
    return [
        {
            "ingredient_id": one["ingredient_id"],
            "name": names.ingredient(one["ingredient_id"]),
            **{key: one[key] for key in ("amount", "unit", "how", "optional", "note")},
            "text": line_text(t, names, one, to),
        }
        for one in lines
    ]
