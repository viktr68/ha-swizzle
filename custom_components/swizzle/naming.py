"""What things are called on the server's side: in the log's event, the sensors, the actions, the
shopping list and what Assist says. The panel names things itself (frontend/src/model.ts)."""

from __future__ import annotations

from typing import Any

from . import bars, catalog, recipes
from .records import Data, Record


class Names:
    """The names in one language, with the household's own as they wrote them."""

    def __init__(self, data: Data, language: str) -> None:
        self.data = data
        self.table: dict[str, Any] = catalog.names_for(language)

    def ingredient(self, ingredient_id: str) -> str:
        """What the bar says: "Limes"."""
        return self.table["ingredients"].get(ingredient_id) or bars.ingredient(self.data, ingredient_id)["name"]

    def one(self, ingredient_id: str) -> str:
        """What one of it is called: "Lime"."""
        return self.table["one"].get(ingredient_id) or self.ingredient(ingredient_id)

    def inline(self, ingredient_id: str, name: str | None = None) -> str:
        """The name inside a sentence: "gin", but "Campari". The household's own stay as typed."""
        name = name or self.ingredient(ingredient_id)
        if ingredient_id not in catalog.INGREDIENTS or ingredient_id in self.table["capital"]:
            return name
        # Dutch writes IJ as one letter.
        first = 2 if name.startswith("IJ") else 1
        return name[:first].lower() + name[first:]

    def item(self, item: Record) -> str:
        """The label on it, else what it is."""
        return item["label"] or self.ingredient(item["ingredient_id"])

    def item_inline(self, item: Record) -> str:
        """The same inside a sentence."""
        return item["label"] or self.inline(item["ingredient_id"])

    def drink(self, drink_id: str) -> str:
        return self.table["drinks"].get(drink_id) or recipes.drink(self.data, drink_id)["name"]

    def version(self, version: Record) -> str:
        return self.table["versions"].get(version["name"], version["name"]) if version["id"] in catalog.VERSIONS else version["name"]

    def glass(self, version: Record) -> str:
        """The glass, or the user's own words for it."""
        return version["glass_text"] if version["glass"] == recipes.OTHER else self.table["glasses"][version["glass"]]

    def bar(self, bar_id: str) -> str:
        return self.data["bars"][bar_id]["name"]
