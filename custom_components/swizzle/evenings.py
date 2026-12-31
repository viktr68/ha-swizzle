"""An evening with guests (SPEC §7c): when, at which bar, with which menu, and which pours are in it.

Like `bars.py`: plain functions on the store's data. Which pours are in an evening follows from their
bar and their time alone, and is worked out again whenever one of those changes.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from . import records
from .messages import SwizzleError
from .records import Data, Record

# One that nobody ends is over after this.
LONGEST = timedelta(hours=24)
# A clock on a tablet can be a little ahead.
SLACK = timedelta(minutes=10)

EVENING_DEFAULTS: Record = {
    "name": None,  # none: its date
    "bar_id": None,
    "menu_id": None,
    "serves": [],  # what the host serves that isn't on the menu, as entries of one (SPEC §7e)
    "started_at": None,
    "ended_at": None,
    "notes": None,
    "photo_ids": [],
    "gone": None,  # the name of its bar and its menu, when that is deleted
}


def _time(value: str) -> datetime:
    return datetime.fromisoformat(value)


def over(evening: Record) -> datetime:
    """When it ended, or will if nobody ends it."""
    return _time(evening["ended_at"]) if evening["ended_at"] else _time(evening["started_at"]) + LONGEST


def is_on(evening: Record, now: datetime) -> bool:
    return evening["ended_at"] is None and now < over(evening)


def at(data: Data, bar_id: str | None, when: str) -> str | None:
    """The evening a pour at this bar and time belongs to."""
    if bar_id is None:
        return None
    moment = _time(when)
    there = (one for one in data["evenings"].values() if one["bar_id"] == bar_id)
    fits = [one for one in there if _time(one["started_at"]) <= moment < over(one)]
    # Two that came from different homes can overlap: then it is the one that started last.
    return max(fits, key=lambda one: _time(one["started_at"]))["id"] if fits else None


def sort_pours(data: Data) -> None:
    """Put every pour in the evening it belongs to. One whose bar is gone stays where it was."""
    for pour in data["pours"].values():
        if pour["bar_id"] is not None:
            pour["evening_id"] = at(data, pour["bar_id"], pour["made_on"])


def _check(data: Data, evening: Record, evening_id: str | None, now: datetime) -> None:
    if evening["bar_id"] is not None:
        records.get(data["bars"], evening["bar_id"])
    if evening["menu_id"] is not None:
        records.get(data["menus"], evening["menu_id"])
    if any(when and _time(when) > now + SLACK for when in (evening["started_at"], evening["ended_at"])):
        raise SwizzleError("in_the_future")
    start, until = _time(evening["started_at"]), over(evening)
    if until <= start:
        raise SwizzleError("evening_backwards")
    for other in data["evenings"].values():
        if other["id"] == evening_id or evening["bar_id"] is None or other["bar_id"] != evening["bar_id"]:
            continue
        if start < over(other) and _time(other["started_at"]) < until:
            raise SwizzleError("evening_on" if is_on(other, now) else "evening_overlaps")


def save(data: Data, values: Record, evening_id: str | None, user_id: str | None, now: datetime) -> Record:
    """Start an evening, put one in afterwards, or correct one."""
    close(data, now)
    if evening_id is None:
        if values.get("bar_id") is None:
            raise SwizzleError("not_found")
        started = values.get("started_at") or now.astimezone(UTC).isoformat()
        made = {**EVENING_DEFAULTS, "photo_ids": [], "serves": [], **values, "started_at": started}
        _check(data, made, None, now)
        evening = records.new(made, user_id)
        data["evenings"][evening["id"]] = evening
    else:
        evening = records.get(data["evenings"], evening_id)
        if "bar_id" in values and values["bar_id"] is None:
            values = {key: value for key, value in values.items() if key != "bar_id"}
        _check(data, {**evening, **values}, evening_id, now)
        records.changed(evening, values)
        # What was picked again is no longer gone.
        gone = {key: name for key, name in (evening["gone"] or {}).items() if evening[f"{key}_id"] is None}
        evening["gone"] = gone or None
    sort_pours(data)
    return evening


def end(data: Data, evening_id: str, now: datetime) -> Record:
    """It is over now. One that is over already stays as it is."""
    evening = records.get(data["evenings"], evening_id)
    if is_on(evening, now):
        # Not before it started, by a clock that was ahead.
        ended = max(now, _time(evening["started_at"]) + timedelta(seconds=1))
        records.changed(evening, {"ended_at": ended.astimezone(UTC).isoformat()})
        sort_pours(data)
    return evening


def delete(data: Data, evening_id: str) -> None:
    """Delete an evening. What was made stays in the log."""
    records.get(data["evenings"], evening_id)
    del data["evenings"][evening_id]
    for pour in data["pours"].values():
        if pour["evening_id"] == evening_id:
            pour["evening_id"] = None


def on_at(data: Data, bar_id: str, now: datetime) -> Record | None:
    """The evening that is on at a bar."""
    return next((one for one in data["evenings"].values() if one["bar_id"] == bar_id and is_on(one, now)), None)


def close(data: Data, now: datetime) -> list[Record]:
    """End the evenings that nobody ended. Returns them."""
    left = [one for one in data["evenings"].values() if one["ended_at"] is None and not is_on(one, now)]
    for evening in left:
        records.changed(evening, {"ended_at": over(evening).astimezone(UTC).isoformat()})
    return left
