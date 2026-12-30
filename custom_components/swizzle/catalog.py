"""The built-in ingredients (SPEC §3, §11): read-only files, apart from what the user wrote."""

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
# Kinds that are served as they are unless the user says otherwise (SPEC §4a).
SERVED_AS_IS = frozenset({"fortified_wine", "wine", "beer_cider"})


def _read(name: str) -> Any:
    return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))


# Read once, when the module is imported (in HA's import executor), so nothing
# reads files in the event loop.
INGREDIENTS: dict[str, dict[str, Any]] = {r["id"]: r for r in _read("ingredients.json")}
NAMES: dict[str, dict[str, Any]] = {
    path.stem: _read(f"names/{path.name}") for path in sorted((DATA_DIR / "names").glob("*.json"))
}


def names_for(language: str) -> dict[str, Any]:
    """The names in a Home Assistant language: exact, else its base, else English."""
    return NAMES.get(language) or NAMES.get(language.replace("_", "-").split("-")[0]) or NAMES["en"]
