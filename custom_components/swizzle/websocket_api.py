"""Websocket commands for the panel (SPEC §3). Any HA user may call them; each one's
`access` mark says what a read-only user may do with it (SPEC §10)."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from . import access
from .const import COLLECTIONS, DOMAIN
from .messages import send_error


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register Swizzle's websocket commands once per HA run."""
    websocket_api.async_register_command(hass, ws_data)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/data"})
@callback
@access.reads
def ws_data(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Everything the panel shows, in one go."""
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        send_error(connection, msg["id"], "not_loaded", "not_loaded")
        return
    data = entries[0].runtime_data.store.data
    connection.send_result(
        msg["id"],
        {
            **{name: list(data[name].values()) for name in COLLECTIONS},
            "settings": data["settings"],
            "access": access.for_panel(data["settings"], connection.user),
        },
    )
