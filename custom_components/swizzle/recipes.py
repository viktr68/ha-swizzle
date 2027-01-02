"""Drinks and the ways to make them (SPEC §4).

Like `bars.py`: plain functions on the store's data. Built-in drinks and versions are read from
`catalog.py` and never changed; what the user does to them is kept apart, in `drink_overrides` and `version_overrides`.
"""

from __future__ import annotations

from typing import Any

from . import catalog, records
from .bars import in_blind_tests, ingredient, on_menus
from .messages import SwizzleError
from .records import Data, Record

OTHER = "other"  # a glass in the user's own words
# What a drink says that is about this household and not about the drink, so a shared recipe has none of it.
OF_THE_HOME = ("photo_ids", "off_menu")


def drink(data: Data, drink_id: str) -> Record:
    """A built-in drink or one of the user's own."""
    return catalog.DRINKS.get(drink_id) or records.get(data["drinks"], drink_id)


def version(data: Data, version_id: str) -> Record:
    """A built-in version or one of the user's own."""
    return catalog.VERSIONS.get(version_id) or records.get(data["versions"], version_id)


def versions_of(data: Data, drink_id: str) -> list[Record]:
    """A drink's versions: the built-in ones, then the user's, oldest first."""
    everything = (*catalog.VERSIONS.values(), *data["versions"].values())
    return [one for one in everything if one["drink_id"] == drink_id]


def house_version(data: Data, drink_id: str) -> Record:
    """The version the household makes: the one picked, else the drink's first."""
    chosen = {**drink(data, drink_id), **data["drink_overrides"].get(drink_id, {})}.get("house_version_id")
    versions = versions_of(data, drink_id)
    return next((one for one in versions if one["id"] == chosen), versions[0])


def photos_of(data: Data, kind: str, record: Record) -> list[str]:
    """The photos of a drink or a version, also of a built-in one."""
    return record.get("photo_ids") or data[f"{kind}_overrides"].get(record["id"], {}).get("photo_ids") or []


def occasions_of(data: Data, drink_id: str) -> list[str]:
    """When a drink is served: for a built-in one what the household says, else what it came with (SPEC §4)."""
    changed = data["drink_overrides"].get(drink_id, {}).get("occasions")
    return drink(data, drink_id)["occasions"] if changed is None else changed


def cover(data: Data, version_id: str) -> str | None:
    """The one photo that stands for a drink in a list or a menu (SPEC §4): that of the version that is
    meant, else the classic's, else the drink's; for the house version the drink's goes before the classic's.
    The same as `Cookbook.cover` in frontend/src/recipes.ts."""
    one = version(data, version_id)
    of = drink(data, one["drink_id"])
    own, whole = photos_of(data, "version", one), photos_of(data, "drink", of)
    if not own and whole and one["id"] == house_version(data, of["id"])["id"]:
        return whole[0]
    classic = versions_of(data, of["id"])[0]
    return next(iter((*own, *photos_of(data, "version", classic), *whole)), None)


def studio_picture(drink_id: str) -> str | None:
    """The name of a built-in drink's studio picture, where that is there: for when it has no `cover` (SPEC §4d).
    The same as `studioOf` in frontend/src/studio.ts."""
    if (one := catalog.DRINKS.get(drink_id)) is None:
        return None
    name = one.get("picture", drink_id)
    return name if name in catalog.STUDIO_PICTURES else None


# --- Drinks ----------------------------------------------------------------


def _check_riff(data: Data, drink_id: str | None, riff_of: str | None) -> None:
    seen: set[str] = set()
    while riff_of is not None and riff_of not in seen:
        if riff_of == drink_id:
            raise SwizzleError("riff_of_itself")
        seen.add(riff_of)
        riff_of = drink(data, riff_of)["riff_of"]


def add_drink(data: Data, values: Record, first: Record, user_id: str | None) -> Record:
    """A new drink with its first version: a drink always has one."""
    if not values.get("name"):
        raise SwizzleError("name_missing")
    _check_riff(data, None, values.get("riff_of"))
    values = {"photo_ids": [], **values}
    checked = _checked(data, {**catalog.VERSION_DEFAULTS, **first, "based_on": None})
    made = records.new({**catalog.DRINK_DEFAULTS, "house_version_id": None, **values}, user_id)
    data["drinks"][made["id"]] = made
    one = records.new({**checked, "drink_id": made["id"], "photo_ids": []}, user_id)
    data["versions"][one["id"]] = one
    return made


def save_drink(data: Data, drink_id: str, values: Record) -> Record:
    """Change one of the user's own drinks. Its versions are saved by themselves."""
    own = records.get(data["drinks"], drink_id)
    if "name" in values and not values["name"]:
        raise SwizzleError("name_missing")
    _check_riff(data, drink_id, values.get("riff_of"))
    return records.changed(own, values)


def delete_drink(data: Data, drink_id: str) -> None:
    """Delete one of the user's own drinks and its versions. Riffs on it stay, on their own."""
    name = records.get(data["drinks"], drink_id)["name"]
    for one in versions_of(data, drink_id):
        _leave_the_log(data, one)
        _no_favourite(data, one["id"])
        on_menus(data, "version_id", one["id"], None)
        in_blind_tests(data, "version_id", one["id"], None, {"version": one["name"]})
    in_blind_tests(data, "drink_id", drink_id, None, {"drink": name})
    for one in (*data["pours"].values(), *data["batches"].values()):
        if one["drink_id"] == drink_id:
            one["drink_id"] = None
            one["gone"] = {**(one["gone"] or {}), "drink": name}
    del data["drinks"][drink_id]
    data["wants"] = {k: w for k, w in data["wants"].items() if w["drink_id"] != drink_id}
    for collection in data["collections"].values():
        collection["drink_ids"] = [one for one in collection["drink_ids"] if one != drink_id]
    data["versions"] = {k: v for k, v in data["versions"].items() if v["drink_id"] != drink_id}
    for other in data["drinks"].values():
        if other["riff_of"] == drink_id:
            records.changed(other, {"riff_of": None})


def _leave_the_log(data: Data, gone: Record) -> None:
    """What was made stays in the log when its version goes: the pour keeps the recipe, and its
    name (SPEC §4, Pour). So does a batch, which has the recipe already (SPEC §7d)."""
    for batch in data["batches"].values():
        if batch["version_id"] == gone["id"]:
            batch["version_id"] = None
            batch["gone"] = {**(batch["gone"] or {}), "version": gone["name"]}
    for pour in data["pours"].values():
        if pour["version_id"] != gone["id"]:
            continue
        pour["version_id"] = None
        pour["gone"] = {**(pour["gone"] or {}), "version": gone["name"], "serves": gone["serves"]}
        if pour["changes"] is None:
            pour["changes"] = {"lines": gone["lines"], "garnish": gone["garnish"]}


def _no_favourite(data: Data, version_id: str) -> None:
    """It goes from everybody's favourites, and nothing takes its place there."""
    for user_id, ids in data["favourites"].items():
        data["favourites"][user_id] = [one for one in ids if one != version_id]


def _kept_apart(overrides: Record, record_id: str, values: Record) -> Record:
    """Keep what the user changed on something built in, and nothing when it is back as it was. Having no
    occasions or no origin is a change too, on a drink that came with some."""
    kept = {k: v for k, v in {**overrides.get(record_id, {}), **values}.items() if v or (k in ("occasions", "origins") and v is not None)}
    if set(kept) <= {"id"}:
        overrides.pop(record_id, None)
    else:
        overrides[record_id] = {"id": record_id, **kept}
    return {"id": record_id, **kept}


def set_override(data: Data, drink_id: str, values: Record) -> Record:
    """What the user changed on a built-in drink."""
    records.get(catalog.DRINKS, drink_id)
    return _kept_apart(data["drink_overrides"], drink_id, values)


def hide_drink(data: Data, drink_id: str, hidden: bool) -> Record:
    """Hide a built-in drink the household doesn't want, or show it again."""
    return set_override(data, drink_id, {"hidden": hidden})


def set_occasions(data: Data, drink_id: str, occasions: list[str]) -> Record:
    """When the household serves a built-in drink. The recipe itself stays as it is."""
    said = [one for one in catalog.LISTS["occasions"] if one in occasions]
    same = said == records.get(catalog.DRINKS, drink_id)["occasions"]
    return set_override(data, drink_id, {"occasions": None if same else said})


def set_origins(data: Data, drink_id: str, origins: list[str]) -> Record:
    """Which countries the household says a built-in drink is from, whatever the order."""
    same = set(origins) == set(records.get(catalog.DRINKS, drink_id)["origins"])
    return set_override(data, drink_id, {"origins": None if same else sorted(origins)})


def set_photos(data: Data, drink_id: str, photo_ids: list[str]) -> Record:
    """The user's own photos of a built-in drink."""
    return set_override(data, drink_id, {"photo_ids": photo_ids})


def set_version_photos(data: Data, version_id: str, photo_ids: list[str]) -> Record:
    """The user's own photos of a built-in version. The recipe itself stays as it is."""
    records.get(catalog.VERSIONS, version_id)
    return _kept_apart(data["version_overrides"], version_id, {"photo_ids": photo_ids})


def set_house_version(data: Data, version_id: str) -> Record:
    """Make a version the one the household makes."""
    drink_id = version(data, version_id)["drink_id"]
    if drink_id in catalog.DRINKS:
        first = version_id == versions_of(data, drink_id)[0]["id"]
        return set_override(data, drink_id, {"house_version_id": None if first else version_id})
    return records.changed(data["drinks"][drink_id], {"house_version_id": version_id})


# --- Versions --------------------------------------------------------------


def checked_lines(data: Data, values: Record) -> Record:
    """Lines and garnish as they will be kept, or the reason why not."""
    if not values["lines"]:
        raise SwizzleError("lines_missing")
    return {
        "lines": [_checked_line(data, line, {}) for line in values["lines"]],
        # A garnish can be left out unless the line says otherwise.
        "garnish": [_checked_line(data, line, {"optional": True}) for line in values.get("garnish") or []],
    }


def _checked_line(data: Data, raw: Record, defaults: Record) -> Record:
    line = {**catalog.LINE_DEFAULTS, **defaults, **raw}
    if line["ingredient_id"] is None:
        raise SwizzleError("not_found")
    ingredient(data, line["ingredient_id"])
    if line["unit"] in catalog.NO_AMOUNT:
        line["amount"] = None
    elif not line["amount"]:
        raise SwizzleError("amount_missing")
    if line["item_id"] is not None:
        records.get(data["items"], line["item_id"])
    return line


def _checked(data: Data, values: Record) -> Record:
    """A whole version, as it will be kept, or the reason why not."""
    if not values["name"]:
        raise SwizzleError("name_missing")
    lines = checked_lines(data, values)
    if values["glass"] is None or (values["glass"] == OTHER and not values["glass_text"]):
        raise SwizzleError("glass_missing")
    return {
        **values,
        "glass_text": values["glass_text"] if values["glass"] == OTHER else None,
        **lines,
    }


def add_version(data: Data, drink_id: str, values: Record, user_id: str | None) -> Record:
    """A new way to make a drink, usually based on another (SPEC §3: also how a built-in is edited)."""
    drink(data, drink_id)
    if (base := values.get("based_on")) is not None and version(data, base)["drink_id"] != drink_id:
        raise SwizzleError("not_found")
    checked = _checked(data, {**catalog.VERSION_DEFAULTS, **values})
    made = records.new({**checked, "drink_id": drink_id, "photo_ids": []}, user_id)
    data["versions"][made["id"]] = made
    return made


def save_version(data: Data, version_id: str, values: Record) -> Record:
    """Change one of the user's own versions. What it is based on stays."""
    own = records.get(data["versions"], version_id)
    whole: dict[str, Any] = {key: own[key] for key in catalog.VERSION_DEFAULTS} | values
    return records.changed(own, _checked(data, {**whole, "based_on": own["based_on"]}))


def delete_version(data: Data, version_id: str) -> None:
    """Delete one of the user's own versions. Those based on it are then based on what it was."""
    own = records.get(data["versions"], version_id)
    drink_id = own["drink_id"]
    if len(versions_of(data, drink_id)) == 1:
        raise SwizzleError("last_version")
    for other in data["versions"].values():
        if other["based_on"] == version_id:
            other["based_on"] = own["based_on"]
    _leave_the_log(data, own)
    _no_favourite(data, version_id)
    del data["versions"][version_id]
    if drink_id in catalog.DRINKS:
        if data["drink_overrides"].get(drink_id, {}).get("house_version_id") == version_id:
            set_override(data, drink_id, {"house_version_id": None})
    elif data["drinks"][drink_id]["house_version_id"] == version_id:
        records.changed(data["drinks"][drink_id], {"house_version_id": None})
    on_menus(data, "version_id", version_id, house_version(data, drink_id)["id"])
    in_blind_tests(data, "version_id", version_id, None, {"version": own["name"]})
