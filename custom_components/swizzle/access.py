"""Who can edit (SPEC §10): the one place Swizzle decides it.

Every websocket command carries a mark:
- `shared`: changes what the household shares; refused for a read-only user.
- `own`: the caller's own pours and ratings; the handler checks whose they are.
- `reads`: changes nothing.
A test fails when a `swizzle/*` command has no mark.
"""

from __future__ import annotations

from collections.abc import Callable
from functools import wraps
import inspect
from typing import Any

from homeassistant.auth.models import User
from homeassistant.core import HomeAssistant

from .const import DOMAIN
from .messages import SwizzleError, send_error

ATTR = "swizzle_access"
SHARED = "shared"
OWN = "own"
READS = "reads"
KINDS = (SHARED, OWN, READS)
SETTING = "read_only_users"
CODE = "unauthorized"


def access_of(func: Any) -> str | None:
    """The mark a command carries, or None when it was forgotten."""
    return getattr(func, ATTR, None)


def _mark(func: Callable, kind: str) -> Callable:
    setattr(func, ATTR, kind)
    return func


def is_read_only(settings: dict[str, Any], user: User | None) -> bool:
    """No user (HA itself) and admins are never read-only."""
    if user is None or user.is_admin:
        return False
    return user.id in (settings.get(SETTING) or [])


def for_panel(settings: dict[str, Any], user: User | None) -> dict[str, Any]:
    """What the panel needs to know about the viewer."""
    return {
        "read_only": is_read_only(settings, user),
        "admin": user is None or user.is_admin,
        "user_id": None if user is None else user.id,
    }


def check_own(settings: dict[str, Any], user: User, pour: dict[str, Any]) -> None:
    """A read-only user changes only the pours they logged themselves."""
    if is_read_only(settings, user) and pour["made_by"] != user.id:
        raise SwizzleError("not_yours")


def _refused(hass: HomeAssistant, connection: Any, msg: dict[str, Any]) -> bool:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        return False  # not loaded: the handler says so
    if not is_read_only(entries[0].runtime_data.store.data["settings"], connection.user):
        return False
    send_error(connection, msg["id"], CODE, "read_only")
    return True


def shared(func: Callable) -> Callable:
    """A command that changes what the household shares."""
    if inspect.iscoroutinefunction(func):

        @wraps(func)
        async def handler(hass: HomeAssistant, connection: Any, msg: dict[str, Any]) -> None:
            if not _refused(hass, connection, msg):
                await func(hass, connection, msg)

    else:

        @wraps(func)
        def handler(hass: HomeAssistant, connection: Any, msg: dict[str, Any]) -> None:
            if not _refused(hass, connection, msg):
                func(hass, connection, msg)

    return _mark(handler, SHARED)


def own(func: Callable) -> Callable:
    """The caller's own pours and ratings: the handler checks what is theirs."""
    return _mark(func, OWN)


def reads(func: Callable) -> Callable:
    """Changes nothing."""
    return _mark(func, READS)
