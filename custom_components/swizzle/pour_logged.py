"""Logging a pour, and the event `swizzle_pour_logged` that tells automations (SPEC §8)."""

from __future__ import annotations

from homeassistant.core import callback
from homeassistant.util import dt as dt_util

from . import pours, recipes
from .const import EVENT_POUR_LOGGED
from .naming import Names
from .records import Record
from .storage import SwizzleData


@callback
def async_log(store: SwizzleData, values: Record, user_id: str | None, user_name: str | None) -> Record:
    """Log a pour and tell it once. The caller saves."""
    data = store.data
    pour = pours.log(data, values, user_id, dt_util.now())
    names = Names(data, store.hass.config.language)
    told: Record = dict.fromkeys(("drink", "version", "item"))
    if pour["version_id"] is not None:
        told["drink"] = names.drink(pour["drink_id"])
        told["version"] = names.version(recipes.version(data, pour["version_id"]))
    elif pour["batch_id"] is not None:
        # From a bottle whose recipe was deleted since.
        told["drink"] = names.drink(pour["drink_id"]) if pour["drink_id"] else pour["gone"].get("drink")
        told["version"] = pour["gone"].get("version")
    else:
        told["item"] = names.item(data["items"][pour["item_id"]])
    store.hass.bus.async_fire(
        EVENT_POUR_LOGGED,
        {
            "pour_id": pour["id"],
            **{key: pour[key] for key in ("drink_id", "version_id", "item_id", "batch_id", "serving", "servings", "bar_id", "made_on")},
            **told,
            "bar": data["bars"][pour["bar_id"]]["name"],
            "user_id": user_id,
            "who": user_name,
        },
    )
    return pour
