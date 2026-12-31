"""The batches: drinks mixed ahead by the bottle, and what is left of them (SPEC §7d).

Like `bars.py`: plain functions on the store's data. A batch keeps the recipe as it was when it was made, and
which lines of it are in the bottle (`put`). It is no item, so it never counts as an ingredient. Its pours are in
the log, and lower it there (pours.py). The sums are in bottling.py.
"""

from __future__ import annotations

from collections.abc import Collection
from datetime import UTC, datetime

from . import bottling, pours, recipes, records
from .messages import SwizzleError
from .records import Data, Record

BATCH_DEFAULTS: Record = {
    "version_id": None,
    "drink_id": None,
    "bar_id": None,  # shared by all bars
    "location": None,
    "made_on": None,  # the day, where the home is
    "drinks": 1,  # how many it was
    "left": 1,
    "left_at": None,  # when somebody last said how many are left
    "size_ml": None,  # the bottle, when it was made to fill one
    "ml": None,  # one drink from the bottle, water included
    "served": bottling.STRAIGHT,
    "water": 0,  # as a part of the rest
    "lines": [],  # the whole recipe, as it was
    "garnish": [],
    "put": [],  # which of the lines are in the bottle
    "serves": 1,
    "method": "build",
    "ice": "none",
    "notes": None,
    "items_used": [],
    "gone": None,  # the names of its drink and its version, when they are deleted
}


def make(
    data: Data,
    version_id: str,
    bar_id: str,
    drinks: int,
    served: str,
    water: float,
    by_hand: Collection[int],
    user_id: str | None,
    now: datetime,
    *,
    size_ml: float | None = None,
    location: str | None = None,
) -> Record:
    """It was mixed: what went in comes out of the bottles once, and the batch is in the bar."""
    version = recipes.version(data, version_id)
    _check_place(data, bar_id, location)
    if not bottling.can(data, version):
        raise SwizzleError("batch_nothing")
    put = bottling.goes_in(data, version, by_hand)
    if not set(by_hand) <= set(put):
        raise SwizzleError("not_found")
    if not bottling.of_one(version, put):
        raise SwizzleError("batch_nothing")
    batch = records.new(
        {
            **BATCH_DEFAULTS,
            **{key: version[key] for key in ("drink_id", "serves", "method", "ice")},
            **{key: [dict(line) for line in version[key]] for key in ("lines", "garnish")},
            "version_id": version_id,
            "bar_id": bar_id,
            "location": location,
            "made_on": now.date().isoformat(),
            "drinks": drinks,
            "left": drinks,
            "size_ml": size_ml,
            "ml": round(bottling.of_one(version, put) * (1 + water), 2),
            "served": served,
            "water": water,
            "put": put,
        },
        user_id,
    )
    batch["items_used"] = pours.take_for_batch(data, batch, now)
    data["batches"][batch["id"]] = batch
    return batch


def _check_place(data: Data, bar_id: str | None, location: str | None) -> None:
    if bar_id is not None:
        records.get(data["bars"], bar_id)
    if location is not None and all(one["id"] != location for one in data["settings"]["locations"]):
        raise SwizzleError("not_found")


def save(data: Data, batch_id: str, values: Record) -> Record:
    """Correct how many are left, or say where it stands."""
    batch = records.get(data["batches"], batch_id)
    _check_place(data, values.get("bar_id"), values.get("location"))
    if "left" in values:
        if values["left"] > batch["drinks"]:
            raise SwizzleError("batch_too_few")
        if values["left"] != batch["left"]:
            values = {**values, "left_at": datetime.now(UTC).isoformat()}
    return records.changed(batch, values)


def delete(data: Data, batch_id: str) -> None:
    """Throw it away, which gives nothing back. What was poured from it stays in the log, and still only took
    what was added when it was served."""
    batch = records.get(data["batches"], batch_id)
    for pour in data["pours"].values():
        if pour["batch_id"] == batch_id:
            pour["batch_id"] = pour["batch_at"] = None
            pour["gone"] = {**(pour["gone"] or {}), "batch": bottling.to_add_lines(batch)}
    del data["batches"][batch_id]


def undo(data: Data, batch_id: str) -> None:
    """It was not made after all: what went in is put back. Not once something was poured from it."""
    batch = records.get(data["batches"], batch_id)
    if any(pour["batch_id"] == batch_id for pour in data["pours"].values()):
        raise SwizzleError("batch_poured")
    pours.give_back(data, batch)
    del data["batches"][batch_id]
