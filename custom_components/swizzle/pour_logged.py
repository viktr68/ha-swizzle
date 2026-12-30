"""Logging a pour, and the event `swizzle_pour_logged` that tells automations (SPEC §8)."""

from __future__ import annotations

from homeassistant.core import callback
from homeassistant.util import dt as dt_util

from . import bars, catalog, pours
from .const import EVENT_POUR_LOGGED
from .records import Record
from .storage import SwizzleData


@callback
def async_log(store: SwizzleData, values: Record, user_id: str | None, user_name: str | None) -> Record:
    """Log a pour and tell it once. The caller saves."""
    data = store.data
    pour = pours.log(data, values, user_id, dt_util.now())
    names = catalog.names_for(store.hass.config.language)
    told: Record = dict.fromkeys(("drink", "version", "item"))
    if pour["version_id"] is not None:
        version = {**catalog.VERSIONS, **data["versions"]}[pour["version_id"]]
        own = data["drinks"].get(pour["drink_id"], {})
        told["drink"] = own.get("name") or names["drinks"][pour["drink_id"]]
        told["version"] = names["versions"].get(version["name"], version["name"])
    else:
        item = data["items"][pour["item_id"]]
        style = bars.ingredient(data, item["ingredient_id"])
        told["item"] = item["label"] or style.get("name") or names["ingredients"][style["id"]]
    store.hass.bus.async_fire(
        EVENT_POUR_LOGGED,
        {
            "pour_id": pour["id"],
            **{key: pour[key] for key in ("drink_id", "version_id", "item_id", "serving", "servings", "bar_id", "made_on")},
            **told,
            "bar": data["bars"][pour["bar_id"]]["name"],
            "user_id": user_id,
            "who": user_name,
        },
    )
    return pour
