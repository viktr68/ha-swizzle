"""Collections (SPEC §4, Collection): the household's own groups of drinks, in its own order.

Like `bars.py`: plain functions on the store's data. A drink that is deleted leaves them in
`recipes.delete_drink`.
"""

from __future__ import annotations

from . import records
from .messages import SwizzleError
from .recipes import drink
from .records import Data, Record

MOST = 1000

COLLECTION_DEFAULTS: Record = {"name": None, "note": None, "drink_ids": []}


def save(data: Data, values: Record, collection_id: str | None, user_id: str | None) -> Record:
    """Make a collection, or change one. Only the fields sent are changed."""
    if "name" in values and not values["name"] or collection_id is None and not values.get("name"):
        raise SwizzleError("name_missing")
    if "drink_ids" in values:
        values = {**values, "drink_ids": [drink(data, one)["id"] for one in dict.fromkeys(values["drink_ids"])]}
    if collection_id is not None:
        return records.changed(records.get(data["collections"], collection_id), values)
    made = records.new({**COLLECTION_DEFAULTS, "drink_ids": [], **values}, user_id)
    data["collections"][made["id"]] = made
    return made


def put(data: Data, collection_id: str, drink_id: str, inside: bool) -> Record:
    """Put one drink in, as the last, or take it out. One that is there already keeps its place."""
    collection = records.get(data["collections"], collection_id)
    drink(data, drink_id)
    there = collection["drink_ids"]
    if inside == (drink_id in there):
        return collection
    return records.changed(collection, {"drink_ids": [*there, drink_id] if inside else [one for one in there if one != drink_id]})


def delete(data: Data, collection_id: str) -> None:
    """Delete a collection. Its drinks stay."""
    records.get(data["collections"], collection_id)
    del data["collections"][collection_id]
