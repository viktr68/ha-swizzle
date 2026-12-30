"""The blind taste test (SPEC §7c): versions of one drink, or things served as they are, scored by number.

Like `bars.py`: plain functions on the store's data. What the numbers are is told to nobody but whoever
set the test up until it is revealed, so a test never leaves the server as it is kept: `for_user` and
`for_guests` say what may be told, and everything that sends one goes through them.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
import hashlib
from typing import Any

from . import bars, recipes, records
from .messages import SwizzleError
from .naming import Names
from .records import Data, Record

LEAST = 2
MOST = {"version_id": 4, "item_id": 8}
MOST_WRITTEN = 30  # guests whose scores are written down
MOST_PHONES = 50
# How long after it was set up a test can come up on the guest page.
ON_THE_PAGE = timedelta(hours=24)

BLIND_DEFAULTS: Record = {
    "name": None,
    "bar_id": None,  # where it is held, which is whose guest page has it; none: that bar is gone
    "numbers": [],  # NUMBER_DEFAULTS each, #1 first
    "scores": {},  # by user: stars or none, for each number
    "guests": [],  # GUEST_DEFAULTS each
    "revealed_at": None,
}
NUMBER_DEFAULTS: Record = {"version_id": None, "drink_id": None, "item_id": None, "gone": None}
GUEST_DEFAULTS: Record = {"id": None, "name": None, "scores": [], "phone": False}


# --- Setting one up, and the reveal ----------------------------------------------


def start(data: Data, values: Record, user_id: str) -> Record:
    """Set one up. `numbers` are versions of one drink, or items, in the order they are served."""
    given = values["numbers"]
    keys = {key for one in given for key in ("version_id", "item_id") if one.get(key) is not None}
    if len(keys) != 1:
        raise SwizzleError("blind_numbers")
    key = keys.pop()
    ids = [one.get(key) for one in given]
    if None in ids or len(set(ids)) != len(ids) or not LEAST <= len(ids) <= MOST[key]:
        raise SwizzleError("blind_numbers")
    numbers = []
    for one in ids:
        if key == "version_id":
            drink_id = recipes.version(data, one)["drink_id"]
            numbers.append({**NUMBER_DEFAULTS, "version_id": one, "drink_id": drink_id})
        else:
            if not records.get(data["items"], one)["serve"]:
                raise SwizzleError("blind_numbers")
            numbers.append({**NUMBER_DEFAULTS, "item_id": one})
    if len({one["drink_id"] for one in numbers}) != 1:
        raise SwizzleError("blind_numbers")
    bar_id = values.get("bar_id") or bars.first_in_use(data)
    if records.get(data["bars"], bar_id)["away"]:
        raise SwizzleError("bar_away", bar=data["bars"][bar_id]["name"])
    test = records.new({**BLIND_DEFAULTS, "name": values.get("name"), "bar_id": bar_id, "numbers": numbers, "scores": {}, "guests": []}, user_id)
    data["blind_tests"][test["id"]] = test
    return test


def _on(data: Data, test_id: str) -> Record:
    """One that isn't over."""
    test = records.get(data["blind_tests"], test_id)
    if test["revealed_at"] is not None:
        raise SwizzleError("blind_over")
    return test


def _their_own(data: Data, test_id: str, user_id: str) -> Record:
    """One that isn't over, for whoever set it up."""
    test = _on(data, test_id)
    if test["created_by"] != user_id:
        raise SwizzleError("blind_not_yours")
    return test


def reveal(data: Data, test_id: str, user_id: str, now: datetime) -> Record:
    return records.changed(_their_own(data, test_id, user_id), {"revealed_at": now.astimezone(UTC).isoformat()})


def delete(data: Data, test_id: str, user_id: str, admin: bool) -> None:
    """Until the reveal only whoever set it up takes it away, or an admin; after it, it is the household's."""
    test = records.get(data["blind_tests"], test_id)
    if test["revealed_at"] is None and not admin and test["created_by"] != user_id:
        raise SwizzleError("blind_not_yours")
    del data["blind_tests"][test_id]


# --- Scores ---------------------------------------------------------------------


def _fits(test: Record, scores: list[float | None]) -> list[float | None]:
    if len(scores) != len(test["numbers"]):
        raise SwizzleError("blind_numbers")
    return scores


def score(data: Data, test_id: str, user_id: str, scores: list[float | None]) -> None:
    """What a user thinks of each number. None for all: nothing after all."""
    test = _on(data, test_id)
    if test["created_by"] == user_id:
        raise SwizzleError("blind_knows")
    others = {who: theirs for who, theirs in test["scores"].items() if who != user_id}
    mine = {user_id: scores} if any(_fits(test, scores)) else {}
    records.changed(test, {"scores": {**others, **mine}})


def write_down(data: Data, test_id: str, user_id: str, guest_id: str | None, name: str | None, scores: list[float | None]) -> None:
    """The score of a guest without an account, by whoever set the test up."""
    test = _their_own(data, test_id, user_id)
    _fits(test, scores)
    written = [one for one in test["guests"] if not one["phone"]]
    if guest_id is None:
        if len(written) >= MOST_WRITTEN:
            raise SwizzleError("blind_enough")
        made = {**GUEST_DEFAULTS, "id": records.new({}, None)["id"], "name": name, "scores": scores}
        records.changed(test, {"guests": [*test["guests"], made]})
        return
    if (guest := next((one for one in written if one["id"] == guest_id), None)) is None:
        raise SwizzleError("not_found")
    guest |= {"name": name, "scores": scores}
    records.changed(test, {})


def strike_out(data: Data, test_id: str, user_id: str, guest_id: str) -> None:
    """Take away a score that was written down."""
    test = _their_own(data, test_id, user_id)
    left = [one for one in test["guests"] if one["phone"] or one["id"] != guest_id]
    records.changed(test, {"guests": left})


def _phone(test: Record, visitor: str) -> str:
    """What a phone's score is kept under: it can be found again, and says nothing of the phone."""
    return hashlib.sha256(f"{test['id']}:{visitor}".encode()).hexdigest()[:32]


def score_by_phone(test: Record, visitor: str, scores: list[float | None]) -> bool:
    """The score of a guest on their own phone. False when no more phones fit."""
    one = _phone(test, visitor)
    guest = next((guest for guest in test["guests"] if guest["id"] == one), None)
    if guest is not None:
        guest["scores"] = _fits(test, scores)
    elif len([guest for guest in test["guests"] if guest["phone"]]) >= MOST_PHONES:
        return False
    else:
        test["guests"].append({**GUEST_DEFAULTS, "id": one, "scores": _fits(test, scores), "phone": True})
    records.changed(test, {})
    return True


# --- What may be told ------------------------------------------------------------


def _scored(test: Record) -> int:
    return len([one for one in (*test["scores"].values(), *(guest["scores"] for guest in test["guests"])) if any(one)])


def for_user(test: Record, user_id: str) -> Record:
    """A test as one user may know it (SPEC §7c)."""
    over, mine = test["revealed_at"] is not None, test["created_by"] == user_id
    written = [one for one in test["guests"] if not one["phone"]]
    guests = test["guests"] if over else written if mine else []
    return {
        **{key: test[key] for key in ("id", "name", "bar_id", "created_by", "created_at", "revealed_at")},
        "count": len(test["numbers"]),
        "scored": _scored(test),
        "yours": test["scores"].get(user_id),
        "numbers": test["numbers"] if over or mine else None,
        "scores": test["scores"] if over else None,
        "guests": [{key: one[key] for key in GUEST_DEFAULTS} for one in guests],
    }


def on_the_page(data: Data, bar_id: str, since: datetime, now: datetime) -> Record | None:
    """The test guests see while the page at a bar is on: the one set up there last, unless it was over
    before that."""

    def shown(test: Record) -> bool:
        if test["bar_id"] != bar_id:
            return False
        if test["revealed_at"] is not None:
            return datetime.fromisoformat(test["revealed_at"]) >= since
        return now - datetime.fromisoformat(test["created_at"]) < ON_THE_PAGE

    # Of two set up in the same second, the later one is further on.
    there = [one for one in reversed(data["blind_tests"].values()) if shown(one)]
    return max(there, key=lambda one: one["created_at"], default=None)


def for_guests(test: Record, names: Names, visitor: str | None) -> Record:
    """A test on the guest page: at the reveal what each number was and how it did, and nobody's score but
    the guest's own."""
    over = test["revealed_at"] is not None
    given = [*test["scores"].values(), *(one["scores"] for one in test["guests"])]
    own = _phone(test, visitor) if visitor else None
    found: list[Record] = []
    for place, number in enumerate(test["numbers"] if over else ()):
        stars = [one[place] for one in given if one[place] is not None]
        average = round(sum(stars) / len(stars), 1) if stars else None
        found.append({"name": told_as(names, number), "average": average, "scores": len(stars)})
    return {
        "id": test["id"],
        "name": test["name"],
        "count": len(test["numbers"]),
        "scored": _scored(test),
        "revealed": over,
        "drink": _drink(test, names) if over else None,
        "numbers": found,
        "yours": next((one["scores"] for one in test["guests"] if one["id"] == own), None),
    }


def _drink(test: Record, names: Names) -> str | None:
    """Whose versions they were."""
    number = test["numbers"][0]
    return names.drink(number["drink_id"]) if number["drink_id"] else (number["gone"] or {}).get("drink")


def told_as(names: Names, number: Record) -> str:
    """What a number was."""
    gone = number["gone"] or {}
    if number["version_id"] is not None:
        return names.version(recipes.version(names.data, number["version_id"]))
    if number["item_id"] is not None:
        return names.item(names.data["items"][number["item_id"]])
    return gone.get("version") or gone.get("label") or names.ingredient(gone["ingredient_id"])
