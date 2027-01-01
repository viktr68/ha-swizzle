"""The built-in ingredients, recipes and glasses (SPEC §3, §4b, §11): read-only files, apart from
what the user wrote."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).parent / "data"

# The kinds an ingredient can be (SPEC §4), in the order the panel lists them.
KINDS = (
    "spirit",
    "liqueur",
    "fortified_wine",
    "wine",
    "beer_cider",
    "bitters",
    "syrup",
    "juice",
    "mixer",
    "fresh",
    "dairy_egg",
    "pantry",
    "other",
)
# Kinds that are served as they are where neither the ingredient nor anything above it says (SPEC §4a).
SERVED_AS_IS = frozenset({"fortified_wine", "wine", "beer_cider"})
# How something can be served as it is, where there is a choice, in the order they are shown.
WAYS = ("neat", "water", "rocks")


def _read(name: str) -> Any:
    return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))


# Read once, when the module is imported (in HA's import executor), so nothing
# reads files in the event loop.
INGREDIENTS: dict[str, dict[str, Any]] = {r["id"]: r for r in _read("ingredients.json")}
NAMES: dict[str, dict[str, Any]] = {
    path.stem: _read(f"names/{path.name}") for path in sorted((DATA_DIR / "names").glob("*.json"))
}


# What a recipe can say, each a list in the order the panel shows it: families, occasions, methods,
# ice, units, what is done with a line, and the glasses with their stand-ins (SPEC §4, §4b).
LISTS: dict[str, Any] = _read("lists.json")
GLASS_IDS = frozenset(glass["id"] for glass in LISTS["glasses"])
# Units that say what to do instead of how much.
NO_AMOUNT = frozenset({"top_up", "rinse"})

LINE_DEFAULTS: dict[str, Any] = {
    "ingredient_id": None,
    "amount": None,
    "unit": "ml",
    "how": None,
    "optional": False,
    "item_id": None,
    "note": None,
}
VERSION_DEFAULTS: dict[str, Any] = {
    "name": None,
    "based_on": None,
    "source": None,
    "method": "shake",
    "glass": None,
    "glass_text": None,
    "ice": "none",
    "serves": 1,
    "lines": [],
    "garnish": [],
    "notes": None,
}
DRINK_DEFAULTS: dict[str, Any] = {
    "name": None,
    "aliases": [],
    "families": [],
    "occasions": [],
    "origins": [],
    "riff_of": None,
    "photo_ids": [],
    "off_menu": False,
}


def _recipes() -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    """The built-in drinks and their versions, in the shape the user's own have. Their `name` and
    `source` are keys: the texts are in names/<lang>.json."""
    drinks: dict[str, dict[str, Any]] = {}
    versions: dict[str, dict[str, Any]] = {}
    for raw in _read("recipes.json"):
        drink = {**DRINK_DEFAULTS, **raw}
        for version in drink.pop("versions"):
            versions[version["id"]] = {
                **VERSION_DEFAULTS,
                **version,
                "drink_id": drink["id"],
                "lines": [{**LINE_DEFAULTS, **line} for line in version["lines"]],
                "garnish": [{**LINE_DEFAULTS, **line} for line in version["garnish"]],
            }
        drinks[drink["id"]] = drink
    return drinks, versions


# A drink's first version is its house version until the user picks another.
DRINKS, VERSIONS = _recipes()
# The versions made with a ready-made mix, and which mix (SPEC §5).
WITH_MIX: dict[str, str] = {
    version["id"]: next(one["ingredient_id"] for one in version["lines"] if INGREDIENTS[one["ingredient_id"]].get("mix"))
    for version in VERSIONS.values()
    if version["name"] == "with_mix"
}

# The studio pictures of built-in drinks that there are so far, by name (SPEC §4d). These are the small ones.
STUDIO_DIR = Path(__file__).parent / "frontend" / "drinks" / "small"
STUDIO_PICTURES = frozenset(file.stem for file in STUDIO_DIR.glob("*.webp"))
# The same for the pictures that ingredients share (SPEC §4c).
INGREDIENT_DIR = Path(__file__).parent / "frontend" / "ingredients" / "small"
INGREDIENT_PICTURES = frozenset(file.stem for file in INGREDIENT_DIR.glob("*.webp"))


def names_for(language: str) -> dict[str, Any]:
    """The names in a Home Assistant language: exact, else its base, else English."""
    return NAMES.get(language) or NAMES.get(language.replace("_", "-").split("-")[0]) or NAMES["en"]
