"""Menus (SPEC §4, Menu): what is on one, in the household's own order.

Like `bars.py`: plain functions on the store's data. What a menu shows guests is worked out by
`shown`, which the guest page uses and the panel and the card have in frontend/src/menus.ts.
"""

from __future__ import annotations

from typing import Any

from . import bars, catalog, matching, recipes, records
from .messages import SwizzleError
from .records import Data, Record

# An entry has one of these, and nothing for the others.
KEYS = ("version_id", "item_id", "ingredient_id")
# What can be on a menu without anybody having it in the bar (SPEC §4a).
ALWAYS = frozenset({matching.WATER})
MOST = 200

MENU_DEFAULTS: Record = {
    "name": None,
    "entries": [],
    "bar_id": None,  # the bar it is for, where things start with it; none: any bar
    "only_makeable": False,  # guests are shown only what can be made now
    "notes": None,
}


def entry(key: str, value: str) -> Record:
    return {**dict.fromkeys(KEYS), key: value}


def _checked(data: Data, raw: Record) -> Record:
    """An entry as it will be kept, or the reason why not."""
    said = {key: raw.get(key) for key in KEYS if raw.get(key) is not None}
    if len(said) != 1:
        raise SwizzleError("not_found")
    key, value = next(iter(said.items()))
    if key == "version_id":
        recipes.version(data, value)
    elif key == "item_id":
        records.get(data["items"], value)
    elif value not in ALWAYS:
        raise SwizzleError("not_found")
    return entry(key, value)


def save(data: Data, values: Record, menu_id: str | None, user_id: str | None) -> Record:
    """Make a menu, or change one. Only the fields sent are changed."""
    if "name" in values and not values["name"] or menu_id is None and not values.get("name"):
        raise SwizzleError("name_missing")
    if values.get("bar_id") is not None:
        records.get(data["bars"], values["bar_id"])
    if "entries" in values:
        kept = [_checked(data, one) for one in values["entries"]]
        values = {**values, "entries": [one for n, one in enumerate(kept) if one not in kept[:n]]}
    if menu_id is not None:
        return records.changed(records.get(data["menus"], menu_id), values)
    menu = records.new({**MENU_DEFAULTS, "entries": [], **values}, user_id)
    data["menus"][menu["id"]] = menu
    return menu


def delete(data: Data, menu_id: str) -> None:
    """Delete a menu. The evenings it was for remember its name."""
    name = records.get(data["menus"], menu_id)["name"]
    for evening in data["evenings"].values():
        if evening["menu_id"] == menu_id:
            evening["menu_id"] = None
            evening["gone"] = {**(evening["gone"] or {}), "menu": name}
    del data["menus"][menu_id]


# --- What guests are shown --------------------------------------------------------


def off_menu(data: Data, kind: str, record_id: str) -> bool:
    """Whether a drink or an item is kept off everything guests look at (SPEC §7b)."""
    if kind == "drink":
        said = {**recipes.drink(data, record_id), **data["drink_overrides"].get(record_id, {})}
    else:
        said = data["items"][record_id]
    return bool(said.get("off_menu"))


def set_off_menu(data: Data, drink_id: str, off: bool) -> Record:
    """Keep a drink off everything guests look at, also a built-in one, or not any more."""
    if drink_id in catalog.DRINKS:
        return recipes.set_override(data, drink_id, {"off_menu": off})
    return records.changed(records.get(data["drinks"], drink_id), {"off_menu": off})


def _can(state: str | None) -> bool:
    """Whether it can be made, or served, also when something has to be fetched for it."""
    return state in (matching.READY, matching.SWAP, matching.FETCH)


def shown(data: Data, matches: Record, bar_id: str | None, menu_id: str | None) -> list[dict[str, Any]]:
    """What guests are shown at a bar, in the order they are shown it: of a menu, or of whatever can be
    made there. Each is `{group, version_id, item_id, batch_id, can}`; tap water has none of the ids. With a
    `batch_id` it is poured from a bottle that was mixed ahead (SPEC §7d), which goes before making it."""
    if (at := matches["bars"].get(bar_id)) is None:
        return []  # the bar is put away, or gone
    served = {one["item_id"]: one for one in at["served"]}
    found: list[dict[str, Any]] = []

    def add(group: str, can: bool, **ids: str | None) -> None:
        found.append({"group": group, "version_id": None, "item_id": None, "batch_id": None, "can": can, **ids})

    if menu_id is None:
        for drink_id in (*data["drinks"], *catalog.DRINKS):
            mixed = matching.bottle(matches, bar_id, drink_id=drink_id)
            version_id = mixed["version_id"] if mixed else at["drinks"][drink_id]
            ready = mixed or at["versions"][version_id]["state"] in (matching.READY, matching.SWAP)
            if ready and not matches["drinks"][drink_id]["hidden"] and not off_menu(data, "drink", drink_id):
                add("drink", True, version_id=version_id, batch_id=mixed and mixed["batch_id"])
        for one in at["served"]:
            if one["state"] == matching.READY and not (one["item_id"] and off_menu(data, "item", one["item_id"])):
                add(one["group"], True, item_id=one["item_id"])
    elif (menu := data["menus"].get(menu_id)) is not None:
        for one in menu["entries"]:
            if (version_id := one["version_id"]) is not None:
                if not off_menu(data, "drink", recipes.version(data, version_id)["drink_id"]):
                    mixed = matching.bottle(matches, bar_id, version_id=version_id)
                    can = bool(mixed) or _can(at["versions"][version_id]["state"])
                    add("drink", can, version_id=version_id, batch_id=mixed and mixed["batch_id"])
            elif (item_id := one["item_id"]) is not None:
                if not off_menu(data, "item", item_id):
                    kind = bars.ingredient(data, data["items"][item_id]["ingredient_id"])["kind"]
                    add(matching.group_of(kind), matching.can_serve(data, matches, item_id), item_id=item_id)
            else:
                add("soft", None in served)
    order = ("drink", *matching.GROUPS)
    # Tap water comes after what somebody went out and bought.
    return sorted(found, key=lambda one: (order.index(one["group"]), one["version_id"] is None and one["item_id"] is None))
