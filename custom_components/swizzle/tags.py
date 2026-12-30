"""Home Assistant's own tags, linked to an item, a place or a bar (SPEC §7c, QR and NFC labels).

Swizzle keeps no tags itself: a link says what one of Home Assistant's tags is on. Scanning it changes
nothing. The phone that scanned it gets a notification that opens the page, since that is the one way
Home Assistant has to open something there. Swizzle listens for the event `tag_scanned` and needs
nothing else of the `tag` integration, so it loads without it.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.util import slugify

from . import records
from .can_make import path_to
from .messages import SwizzleError
from .naming import Names
from .records import Data, Record

if TYPE_CHECKING:
    from .storage import SwizzleData

EVENT_TAG_SCANNED = "tag_scanned"  # Home Assistant's own
ITEM, PLACE, BAR = "item", "place", "bar"
KINDS = (ITEM, PLACE, BAR)


def link(data: Data, tag_id: str, kind: str, target_id: str, notify: bool) -> Record:
    """Say what a tag is on. A tag is on one thing."""
    if _name(data, None, kind, target_id) is None:
        raise SwizzleError("not_found")
    data["tag_links"][tag_id] = {"kind": kind, "id": target_id, "notify": notify}
    return data["tag_links"][tag_id]


def unlink(data: Data, tag_id: str) -> None:
    records.get(data["tag_links"], tag_id)
    del data["tag_links"][tag_id]


def path(kind: str, target_id: str) -> str:
    """The page a label opens, as `labelPath` in frontend/src/labels.ts has it."""
    return path_to("tonight", "at", target_id) if kind == BAR else path_to("bar", kind, target_id)


def _name(data: Data, names: Names | None, kind: str, target_id: str) -> str | None:
    """What the tag is on, or None when that is gone. Without names only whether it is there."""
    if kind == ITEM:
        item = data["items"].get(target_id)
        return item and (names.item(item) if names else target_id)
    if kind == BAR:
        bar = data["bars"].get(target_id)
        return bar and bar["name"]
    return next((one["name"] for one in data["settings"].get("locations", ()) if one["id"] == target_id), None)


def tidy(data: Data) -> None:
    """Forget the links to what is gone."""
    links = data["tag_links"]
    for tag_id in [one for one, to in links.items() if _name(data, None, to["kind"], to["id"]) is None]:
        del links[tag_id]


def _phone(hass: HomeAssistant, device_id: str | None) -> str | None:
    """The action that notifies the phone that scanned: the app names it after the phone."""
    device = dr.async_get(hass).async_get(device_id) if device_id else None
    for entry_id in device.config_entries if device else ():
        entry = hass.config_entries.async_get_entry(entry_id)
        if entry is None or entry.domain != "mobile_app":
            continue
        action = f"mobile_app_{slugify(entry.data.get('device_name') or device.name or '')}"
        if hass.services.has_service("notify", action):
            return action
    return None


@callback
def async_listen(hass: HomeAssistant, store: SwizzleData) -> CALLBACK_TYPE:
    """Offer the page on the phone that scans a linked tag. Returns what stops it."""

    @callback
    def scanned(event: Event) -> None:
        to = store.data["tag_links"].get(event.data.get("tag_id"))
        if to is None or not to["notify"]:
            return
        names = Names(store.data, hass.config.language)
        name = _name(store.data, names, to["kind"], to["id"])
        action = _phone(hass, event.data.get("device_id"))
        if name is None or action is None:
            return
        where = path(to["kind"], to["id"])
        # `url` is what the app on an iPhone opens, `clickAction` the one on Android. A new scan takes
        # the place of the one before it.
        data = {"url": where, "clickAction": where, "tag": "swizzle_tag"}
        message = {"title": name, "message": names.table["tag_open"], "data": data}
        hass.async_create_task(hass.services.async_call("notify", action, message))

    return hass.bus.async_listen(EVENT_TAG_SCANNED, scanned)
