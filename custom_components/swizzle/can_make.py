"""What can be had now, as plain facts for automations, voice and other apps (SPEC §8c).

`swizzle.what_can_i_make` answers with this. What can be made is matching.py's to say; here it is only
told. The field names, the family keys and the ids of built-in ingredients are a promise: they are
added to, never renamed. Nothing in it is about the household.
"""

from __future__ import annotations

from typing import Any
from urllib.parse import quote

from . import amounts, bars, catalog, recipes, strength
from .const import PANEL_URL_PATH
from .matching import READY, SWAP, WATER, bottle, on_hand
from .naming import Names
from .records import Data, Record

NOW = (READY, SWAP)
# What a bottle can be that nobody has marked as served as it is.
BOTTLES = frozenset({"spirit", "fortified_wine"})
# What is usual where neither the ingredient nor one above it says.
_USUAL_ABV = {"spirit": 40, "liqueur": 20, "fortified_wine": 18, "wine": 12, "beer_cider": 5}
WITHOUT_ALCOHOL = frozenset({"juice", "mixer", "syrup", "fresh", "dairy_egg", "pantry"})


def path_to(tab: str, page: str, record_id: str) -> str:
    """Where something opens in the panel, as `toPath` in frontend/src/nav.ts writes it."""
    return f"/{PANEL_URL_PATH}/{tab}/{page}/{quote(record_id, safe='')}"


def line(data: Data, ingredient_id: str) -> list[str]:
    """The built-in ingredients it is a kind of, from general to specific."""
    return [one for one in reversed(bars.line_up(data, ingredient_id)) if one in catalog.INGREDIENTS]


def base(data: Data, version: Record) -> str:
    """The main ingredient of a recipe: the spirit that gives the most of the alcohol, unless a wine
    gives more, as in sangria. Without a spirit, whatever gives the most; without alcohol, the most of
    what is measured out."""

    def alcohol(one: Record) -> float:
        abv = bars.inherited(data, one["ingredient_id"], "abv")
        usual = _USUAL_ABV.get(bars.ingredient(data, one["ingredient_id"])["kind"], 0)
        return (amounts.poured(one, 1) or 0) * (usual if abv is None else abv)

    def ml(one: Record) -> float:
        return 0 if one["unit"] == amounts.TOP_UP else amounts.poured(one, 1) or 0

    lines = [one for one in version["lines"] if not one["optional"] and one["how"] != strength.BESIDE and one["unit"] != "rinse"]
    of: dict[str, list[Record]] = {}
    for one in lines or version["lines"]:
        of.setdefault(bars.ingredient(data, one["ingredient_id"])["kind"], []).append(one)
    spirits = of.get("spirit", [])
    wines = [one for kind in ("wine", "fortified_wine", "beer_cider") for one in of.get(kind, [])]
    rest = [one for kind in ("juice", "mixer", "syrup") for one in of.get(kind, [])]
    if spirits or wines or "liqueur" in of:
        best = max([*spirits, *wines] if spirits else [*of.get("liqueur", []), *wines], key=alcohol)
    else:
        best = max(rest or lines or version["lines"], key=ml)
    return best["ingredient_id"]


def _abv(percent: float | None) -> float | int | None:
    if percent is None:
        return None
    rounded = round(percent, 1)
    return int(rounded) if rounded == int(rounded) else rounded


def places(matches: Record, drink_id: str) -> list[Record]:
    """Where a drink can be had now, and which version: made from its recipe, or poured from a bottle that was
    mixed ahead (SPEC §7d), which has a `batch_id`."""
    of = matches["drinks"][drink_id]
    found = [{**one, "batch_id": None} for one in of["at"]] if of["state"] in NOW else []
    there = {one["bar_id"] for one in found}
    for bar_id in matches["bars"]:
        if bar_id not in there and (one := bottle(matches, bar_id, drink_id=drink_id)):
            found.append({"bar_id": bar_id, "version_id": one["version_id"], "batch_id": one["batch_id"]})
    return found


def swapped(matches: Record, place: Record) -> list[Record]:
    """What stands in for what in a drink at one of its places."""
    at = matches["bars"][place["bar_id"]]
    return (at["batches"][place["batch_id"]] if place["batch_id"] else at["versions"][place["version_id"]])["swaps"]


def ready_drinks(data: Data, matches: Record, bar_id: str | None = None) -> list[tuple[str, list[Record]]]:
    """The drinks that can be had now, each with its places.

    The household's own come first, then the built-in ones in the order they ship, which begins with
    the classics. A drink that is hidden isn't one of them.
    """
    found = []
    for drink_id in (*data["drinks"], *catalog.DRINKS):
        if (at := matches["drinks"].get(drink_id)) is None or at["hidden"]:
            continue
        if there := [one for one in places(matches, drink_id) if bar_id in (None, one["bar_id"])]:
            found.append((drink_id, there))
    return found


def swaps(names: Names, matches: Record, place: Record) -> list[dict[str, str]]:
    """What stands in for what in a drink that can be made with a swap, by name (SPEC §5)."""
    return [
        {"for": names.ingredient(one["for"]), "use": names.ingredient(one["use"])}
        for one in swapped(matches, place)
    ]


def entries(data: Data, matches: Record, language: str) -> list[dict[str, Any]]:
    """Everything that can be had now, the best guess at what to show first at the top: drinks, then
    what is served as it is, then the bottles."""
    names = Names(data, language)
    found: list[dict[str, Any]] = []

    for drink_id, there in ready_drinks(data, matches):
        version = recipes.version(data, there[0]["version_id"])
        percent = strength.of_drink(data, version)
        found.append(
            {
                "type": "drink",
                "name": names.drink(drink_id),
                "families": list(recipes.drink(data, drink_id)["families"]),
                "base": line(data, base(data, version)),
                "abv": None if percent is None else round(percent),
                "alcohol": strength.has_alcohol(data, version),
                "path": path_to("drinks", "drink", drink_id),
                "swaps": swaps(names, matches, there[0]),
            }
        )

    def thing(item: Record, sort: str) -> dict[str, Any]:
        percent = strength.of_item(data, item)
        kind = bars.ingredient(data, item["ingredient_id"])["kind"]
        if percent is None and kind in WITHOUT_ALCOHOL:
            percent = 0
        return {
            "type": sort,
            "name": names.item(item),
            "families": [],
            "base": line(data, item["ingredient_id"]),
            "abv": _abv(percent),
            "alcohol": kind in strength.ALCOHOLIC if percent is None else percent >= strength.WITHOUT,
            "path": path_to("bar", "item", item["id"]),
            "swaps": [],
        }

    # The same thing at two bars is one thing here: nothing says which bar.
    seen: set[Any] = set()

    def once(item: Record) -> bool:
        if (what := bars.thing(item)) in seen:
            return False
        seen.add(what)
        return True

    order = {group: n for n, group in enumerate(("beer", "wine", "soft", "other"))}
    served = {
        one["item_id"]: one["group"]
        for at in matches["bars"].values()
        for one in at["served"]
        if one["state"] == READY and one["item_id"] is not None
    }
    for item_id in sorted(served, key=lambda one: (order[served[one]], names.item(data["items"][one]).casefold())):
        if once(item := data["items"][item_id]):
            found.append(thing(item, "served"))
    if any(one["item_id"] is None for at in matches["bars"].values() for one in at["served"]):
        found.append(
            {
                **{"type": "served", "name": names.ingredient(WATER), "families": [], "base": [WATER]},
                **{"abv": 0, "alcohol": False, "path": f"/{PANEL_URL_PATH}", "swaps": []},
            }
        )

    bottles = [
        item
        for item in data["items"].values()
        if not item["serve"]
        and on_hand(item)
        and item["bar_id"] in (None, *matches["bars"])
        and bars.ingredient(data, item["ingredient_id"])["kind"] in BOTTLES
    ]
    for item in sorted(bottles, key=lambda one: names.item(one).casefold()):
        if once(item):
            found.append(thing(item, "bottle"))
    return found
