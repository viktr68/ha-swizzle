"""The Want to make list, one for the household (SPEC §7c): drinks to try, and beers and wines to
try, which can be just a name.

Like `bars.py`: plain functions on the store's data.
"""

from __future__ import annotations

from datetime import date

from . import records
from .messages import SwizzleError
from .recipes import drink
from .records import Data, Record


def add(data: Data, values: Record, user_id: str | None) -> Record:
    """Put a drink on the list, or a few words. A drink is there once: a ticked one is wanted again."""
    drink_id, text = values.get("drink_id"), values.get("text")
    if (drink_id is None) == (text is None):
        raise SwizzleError("want_missing")
    if drink_id is not None:
        drink(data, drink_id)
        for one in data["wants"].values():
            if one["drink_id"] == drink_id:
                note = values.get("note") or one["note"]
                return records.changed(one, {"done_on": None, "note": note})
    want = records.new({"drink_id": drink_id, "text": text, "note": values.get("note"), "done_on": None}, user_id)
    data["wants"][want["id"]] = want
    return want


def save(data: Data, want_id: str, values: Record) -> Record:
    """Change the note, or the words when it isn't one of the drinks."""
    want = records.get(data["wants"], want_id)
    if "text" in values and (want["drink_id"] is None) == (values["text"] is None):
        raise SwizzleError("want_missing")
    return records.changed(want, values)


def tick(data: Data, want_id: str, done: bool, today: date) -> Record:
    """Made or tried, or not after all."""
    return records.changed(
        records.get(data["wants"], want_id), {"done_on": today.isoformat() if done else None}
    )


def delete(data: Data, want_id: str) -> None:
    """Take it off the list."""
    records.get(data["wants"], want_id)
    del data["wants"][want_id]
