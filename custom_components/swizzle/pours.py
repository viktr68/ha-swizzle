"""The log: what was made, and what was served as it is (SPEC §4, Pour; §4a; §6a).

Like `bars.py`: plain functions on the store's data. A pour remembers what it took from which
bottle, so that taking it back or correcting it puts the same back.
"""

from __future__ import annotations

from datetime import UTC, datetime
from math import ceil

from . import amounts, bars, bottling, catalog, evenings, matching, recipes, records
from .messages import SwizzleError
from .records import Data, Record

GLASS = "glass"
BOTTLE = "bottle"  # or a can
SERVINGS = (GLASS, BOTTLE)

POUR_DEFAULTS: Record = {
    "version_id": None,  # a drink that was made
    "drink_id": None,
    "item_id": None,  # or something served as it is
    "bar_id": None,
    "made_on": None,
    "made_by": None,
    "servings": 1,
    "serving": None,
    "for": None,
    "ratings": {},  # by user
    "notes": None,
    "changes": None,  # the lines and garnish as made, when not as the recipe says
    "items_used": [],
    "photo_ids": [],
    "evening_id": None,  # the one that was on (SPEC §7c)
    "batch_id": None,  # the bottle it was poured from (SPEC §7d)
    "batch_at": None,  # what that said in `left_at` then
    "want_id": None,  # what it ticked off on the Want to make list
    "gone": None,  # what it was, when that is deleted
}
# What decides what a pour takes from the bar. The rest is only told.
MEASURES = ("version_id", "bar_id", "made_on", "servings", "serving", "changes")
TOLD = ("for", "notes")

# Which cans and bottles are opened for a drink, and how big one can be: a big bottle does for several.
OPENED = frozenset({"beer_cider", "mixer"})
OPENED_ML = 500

# What a glass is, until the household says otherwise (SPEC §4a).
GLASS_ML = {"wine": 150, "fortified": 75, "spirit": 40, "beer": 330, "soft": 250}
_GLASS_OF_KIND = {"fortified_wine": "fortified", "spirit": "spirit", "liqueur": "spirit", "wine": "wine", "beer_cider": "beer"}


def glass_ml(data: Data, item: Record) -> float:
    """How much is in a glass of something."""
    group = _GLASS_OF_KIND.get(amounts.of(data, item), "soft")
    return data["settings"].get("glass_ml", {}).get(group, GLASS_ML[group])


# --- What a pour takes, and gives back ----------------------------------------


def _added(data: Data, pour: Record) -> list[Record] | None:
    """What was added to one drink from a batch, also when that batch is gone. None: it wasn't from one."""
    if pour["batch_id"] is not None:
        return bottling.to_add_lines(data["batches"][pour["batch_id"]])
    return (pour["gone"] or {}).get("batch")


def _recipe(data: Data, pour: Record) -> tuple[list[Record], int]:
    """The lines as they were made, and how many drinks they make."""
    if (added := _added(data, pour)) is not None:
        return added, 1
    if pour["version_id"] is not None:
        version = recipes.version(data, pour["version_id"])
        serves = version["serves"]
    else:
        version, serves = {"lines": [], "garnish": []}, (pour["gone"] or {}).get("serves", 1)
    made = pour["changes"] or version
    return [*made["lines"], *made["garnish"]], serves


def _cans(item: Record, ml: float, servings: int) -> int:
    """How many cans or bottles were opened for this many ml."""
    if item["size_ml"] is None:
        return servings  # one each
    return ceil((ml - amounts.EXACT) / item["size_ml"]) if item["size_ml"] <= OPENED_ML else 0


def _takes(data: Data, pour: Record, before: list[str], now: datetime) -> list[tuple[str, float | None]]:
    """Which items a pour used, and how many ml of each where that can be said."""
    if pour["item_id"] is not None:
        item = data["items"][pour["item_id"]]
        each = item["size_ml"] if pour["serving"] == BOTTLE else glass_ml(data, item)
        return [(item["id"], each and each * pour["servings"])]
    if pour["bar_id"] is None:
        return []
    lines, serves = _recipe(data, pour)
    times = pour["servings"] / serves
    needs = [None if (need := amounts.needed(line)) is None else need * times for line in lines]
    used: dict[str, float | None] = {}
    poured = matching.poured_from(data, lines, pour["bar_id"], needs, before, now.date())
    for line, item_id in zip(lines, poured, strict=True):
        if item_id is None:
            continue
        ml = amounts.poured(line, times)
        used[item_id] = used.get(item_id) if ml is None else (used.get(item_id) or 0) + ml
    return list(used.items())


def _day(pour: Record, now: datetime) -> str:
    """The day it was made, where the home is."""
    return datetime.fromisoformat(pour["made_on"]).astimezone(now.tzinfo).date().isoformat()


def _take(data: Data, pour: Record, before: list[str], now: datetime) -> None:
    """Lower what the pour used, where that is kept track of."""
    pour["items_used"] = _taken(data, pour, before, now)


def _taken(data: Data, pour: Record, before: list[str], now: datetime) -> list[Record]:
    made_on = datetime.fromisoformat(pour["made_on"])
    day = _day(pour, now)
    used = []
    for item_id, ml in _takes(data, pour, before, now):
        item, took = data["items"][item_id], None
        # Whoever said how much is left after this was made has seen what it took.
        if item["amount_at"] is None or datetime.fromisoformat(item["amount_at"]) <= made_on:
            if item["count"] is not None:
                count = 0
                if pour["item_id"] is not None:
                    count = pour["servings"] if pour["serving"] == BOTTLE else 0
                elif ml and amounts.of(data, item) in OPENED:
                    count = _cans(item, ml, pour["servings"])
                took = amounts.take_count(item, count)
            elif ml:
                took = amounts.take(item, ml, day)
        used.append({"item_id": item_id, "ml": None if ml is None else round(ml, 2), "took": took})
    return used


def take_for_batch(data: Data, batch: Record, now: datetime) -> list[Record]:
    """Take what goes in the bottle, as if it were one round of all its drinks. Returns its `items_used`."""
    lines = [batch["lines"][n] for n in batch["put"]]
    made = {"changes": {"lines": lines, "garnish": []}, "gone": {"serves": batch["serves"]}}
    return _taken(data, {**POUR_DEFAULTS, **made, "bar_id": batch["bar_id"], "made_on": utc(now), "servings": batch["drinks"]}, [], now)


def take_lines(data: Data, lines: list[Record], bar_id: str, now: datetime) -> list[Record]:
    """Take what some lines ask for, once, for something that is no drink (homemade.py). Returns its `items_used`."""
    made = {"changes": {"lines": lines, "garnish": []}, "gone": {"serves": 1}}
    return _taken(data, {**POUR_DEFAULTS, **made, "bar_id": bar_id, "made_on": utc(now)}, [], now)


def give_back(data: Data, pour: Record) -> list[str]:
    """Undo what a pour or a batch took. Returns the items it used."""
    for used in reversed(pour["items_used"]):
        if used["took"] and (item := data["items"].get(used["item_id"])):
            amounts.put_back(item, used["took"])
    return [used["item_id"] for used in pour["items_used"]]


# --- From a batch (SPEC §7d) --------------------------------------------------


def _of_batch(data: Data, batch: Record) -> Record:
    """What a pour from a batch says it was: what is in the bottle, whatever became of its version since."""
    changes = {key: batch[key] for key in ("lines", "garnish")}
    gone = None
    if batch["version_id"] is None:
        gone = {**(batch["gone"] or {}), "serves": batch["serves"]}
    of = {"version_id": batch["version_id"], "drink_id": batch["drink_id"], "changes": changes}
    return {**of, "gone": gone, "batch_at": batch["left_at"]}


def _pour_out(data: Data, pour: Record, servings: int) -> None:
    """Lower the batch by so many drinks, or put them back in it. Not when somebody has said since how many
    are left: whoever looked has seen what was poured."""
    batch = data["batches"].get(pour["batch_id"])
    if batch is None or not servings or pour["batch_at"] != batch["left_at"]:
        return
    if servings > batch["left"]:
        raise SwizzleError("batch_too_few")
    records.changed(batch, {"left": min(batch["drinks"], batch["left"] - servings)})


# --- Logging and correcting ---------------------------------------------------


def is_served(pour: Record) -> bool:
    """Whether it was served as it is, also when that has been deleted since."""
    return pour["item_id"] is not None or "ingredient_id" in (pour["gone"] or {})


def _check(data: Data, pour: Record, now: datetime) -> None:
    """A pour as it will be kept, or the reason why not."""
    if pour["bar_id"] is not None:
        records.get(data["bars"], pour["bar_id"])
    # A clock on a tablet can be a little ahead.
    if (datetime.fromisoformat(pour["made_on"]) - now).total_seconds() > 600:
        raise SwizzleError("in_the_future")
    if is_served(pour):
        pour["serving"] = pour["serving"] or GLASS
        pour["changes"] = None
        return
    pour["serving"] = None
    version = None
    if pour["version_id"] is not None:
        version = recipes.version(data, pour["version_id"])
        if pour["drink_id"] not in (None, version["drink_id"]):
            raise SwizzleError("not_found")
        pour["drink_id"] = version["drink_id"]
    if pour["changes"] is not None:
        pour["changes"] = recipes.checked_lines(data, pour["changes"])
        if version is not None and pour["changes"] == {key: version[key] for key in ("lines", "garnish")}:
            pour["changes"] = None


def log(data: Data, values: Record, user_id: str | None, now: datetime) -> Record:
    """Something was made, or served as it is, or poured from a batch."""
    if sum(values.get(key) is not None for key in ("version_id", "item_id", "batch_id")) != 1:
        raise SwizzleError("not_found")
    if values.get("batch_id") is not None:
        values = {**values, **_of_batch(data, records.get(data["batches"], values["batch_id"]))}
    rating = values.pop("rating", None)
    given = {"ratings": {} if rating is None or user_id is None else {user_id: rating}, "photo_ids": []}
    made = {**POUR_DEFAULTS, **values, **given, "made_on": values.get("made_on") or utc(now), "made_by": user_id}
    if made["item_id"] is not None:
        records.get(data["items"], made["item_id"])
    _check(data, made, now)
    made["evening_id"] = evenings.at(data, made["bar_id"], made["made_on"])
    pour = records.new(made, user_id)
    _pour_out(data, pour, pour["servings"])
    _take(data, pour, [], now)
    data["pours"][pour["id"]] = pour
    _tick(data, pour, now)
    return pour


def save(data: Data, pour_id: str, values: Record, now: datetime) -> Record:
    """Correct a pour. What it took is put back and taken again when that makes a difference."""
    pour = records.get(data["pours"], pour_id)
    if _added(data, pour) is not None:
        # What was in the bottle, it was.
        values = {key: value for key, value in values.items() if key not in ("version_id", "changes")}
    if pour["version_id"] is None:
        # Its recipe is gone, or it never had one: what was made is what it says itself.
        values = {key: value for key, value in values.items() if key != "version_id"}
        if values.get("changes", pour["changes"]) is None:
            values.pop("changes", None)
    elif "version_id" in values and values["version_id"] is None:
        raise SwizzleError("not_found")
    corrected = {**pour, **values}
    _check(data, corrected, now)
    _pour_out(data, pour, corrected["servings"] - pour["servings"])
    again = any(corrected[key] != pour[key] for key in MEASURES)
    records.changed(pour, {key: corrected[key] for key in (*MEASURES, *TOLD)})
    if pour["bar_id"] is not None:
        pour["evening_id"] = evenings.at(data, pour["bar_id"], pour["made_on"])
    # Where the bar or the bottle is gone, nobody can say what it would have taken there.
    if again and (pour["bar_id"] if not is_served(pour) else pour["item_id"]) is not None:
        _take(data, pour, give_back(data, pour), now)
    return pour


def rate(data: Data, pour_id: str, user_id: str, rating: float | None) -> Record:
    """What somebody thinks of it: one number each (SPEC §10). None: nothing after all."""
    pour = records.get(data["pours"], pour_id)
    others = {who: stars for who, stars in pour["ratings"].items() if who != user_id}
    return records.changed(pour, {"ratings": others if rating is None else {**others, user_id: rating}})


def delete(data: Data, pour_id: str) -> None:
    """Take a pour out of the log, and put back what it took."""
    pour = records.get(data["pours"], pour_id)
    give_back(data, pour)
    _pour_out(data, pour, -pour["servings"])
    del data["pours"][pour_id]
    _untick(data, pour)


def keep_as_version(data: Data, pour_id: str, drink_id: str, values: Record, user_id: str | None) -> Record:
    """What was made another way becomes a version, and that is what the pour was (SPEC §4, Pour)."""
    pour = records.get(data["pours"], pour_id)
    if pour["drink_id"] != drink_id:
        raise SwizzleError("not_found")
    version = recipes.add_version(data, drink_id, values, user_id)
    gone = {key: value for key, value in (pour["gone"] or {}).items() if key not in ("version", "serves")}
    made: Record = {"version_id": version["id"], "gone": gone or None}
    if pour["changes"] == {key: version[key] for key in ("lines", "garnish")}:
        made["changes"] = None
    records.changed(pour, made)
    return version


# --- The Want to make list ---------------------------------------------------


def _tick(data: Data, pour: Record, now: datetime) -> None:
    """Made, so it is off the list (SPEC §7c)."""
    for want in data["wants"].values():
        if want["drink_id"] is not None and want["drink_id"] == pour["drink_id"] and not want["done_on"]:
            records.changed(want, {"done_on": _day(pour, now)})
            pour["want_id"] = want["id"]


def _untick(data: Data, pour: Record) -> None:
    """Not made after all, so still wanted; unless it was made another time too."""
    want = data["wants"].get(pour["want_id"])
    if want is None or not want["done_on"]:
        return
    other = next((one for one in data["pours"].values() if one["drink_id"] == pour["drink_id"]), None)
    if other is not None:
        other["want_id"] = want["id"]
    else:
        records.changed(want, {"done_on": None})


# --- Favourites ----------------------------------------------------------------


def favourite(data: Data, version_id: str, user_id: str, on: bool) -> list[str]:
    """Mark a version as one of somebody's favourites, or not any more. Favourites are per user (SPEC §10)."""
    recipes.version(data, version_id)
    mine = [one for one in data["favourites"].get(user_id, []) if one != version_id]
    data["favourites"][user_id] = [*mine, version_id] if on else mine
    return data["favourites"][user_id]


def favourites_by_version(data: Data) -> None:
    """Until minor version 17 a favourite was a drink. It becomes the house version, which is the one the lists
    showed. A drink that is gone was no favourite any more; what is a version already stays."""
    versions = {**catalog.VERSIONS, **data["versions"]}

    def house(drink_id: str) -> str | None:
        own = [version_id for version_id, one in versions.items() if one.get("drink_id") == drink_id]
        kept = {**data["drinks"].get(drink_id, {}), **data["drink_overrides"].get(drink_id, {})}
        return chosen if (chosen := kept.get("house_version_id")) in own else next(iter(own), None)

    for user_id, ids in data["favourites"].items():
        # A file that is imported is checked after this, so what isn't a list of ids is left for that.
        if isinstance(ids, list) and all(isinstance(one, str) for one in ids):
            now = [one if one in versions else house(one) for one in ids]
            data["favourites"][user_id] = [one for one in dict.fromkeys(now) if one is not None]


def utc(value: datetime) -> str:
    """A moment as it is stored."""
    return value.astimezone(UTC).isoformat()
