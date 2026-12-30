"""What every record the user wrote has in common: an id, when it was made and by whom (SPEC §4)."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from .messages import SwizzleError

type Record = dict[str, Any]
type Data = dict[str, Any]


def _now() -> str:
    return datetime.now(UTC).isoformat(timespec="seconds")


def new(values: Record, user_id: str | None) -> Record:
    """A record with an id of its own. The caller puts it where it belongs."""
    now = _now()
    return {"id": uuid4().hex, **values, "created_at": now, "updated_at": now, "created_by": user_id}


def changed(record: Record, values: Record) -> Record:
    """Change a record in place."""
    record.update(values)
    record["updated_at"] = _now()
    return record


def get(records: dict[str, Record], record_id: str) -> Record:
    """A record that has to be there."""
    if (record := records.get(record_id)) is None:
        raise SwizzleError("not_found")
    return record
