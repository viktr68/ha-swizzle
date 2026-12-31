"""Who can edit (SPEC §10): the one place Swizzle decides it.

Every websocket command and every action carries a mark:
- `shared`: changes what the household shares; refused for a read-only user.
- `own`: the caller's own pours and ratings; the handler checks whose they are.
- `reads`: changes nothing.
- `admin`: only for an admin of the home: who may only look, and everybody's data in one file.
A test fails when a `swizzle/*` command or a `swizzle.*` action has no mark, or a switch or a button in a
notification. What Assist changes is asked about here too (`check_shared`).
"""

from __future__ import annotations

from collections.abc import Callable
from functools import wraps
import inspect
from typing import Any

from homeassistant.auth.models import User
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import UnknownUser

from .const import DOMAIN
from .messages import SwizzleError, send_error

ATTR = "swizzle_access"
SHARED = "shared"
OWN = "own"
READS = "reads"
ADMIN = "admin"
KINDS = (SHARED, OWN, READS, ADMIN)
SETTING = "read_only_users"
# Whether the guest page may be reached from outside (SPEC §7b). Only an admin changes it.
GUEST_REMOTE = "guest_remote"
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


async def async_user(hass: HomeAssistant, context: Context) -> User | None:
    """Who is behind an action or something said to Assist. None: Home Assistant itself, such as an
    automation, or a voice device that nobody is signed in to."""
    if context.user_id is None:
        return None
    if (user := await hass.auth.async_get_user(context.user_id)) is None:
        raise UnknownUser(context=context)
    return user


def check_shared(settings: dict[str, Any], user: User | None) -> None:
    """A read-only user doesn't change what the household shares."""
    if is_read_only(settings, user):
        raise SwizzleError("read_only")


def check_admin(user: User | None) -> None:
    """Some things are for an admin of the home."""
    if user is not None and not user.is_admin:
        raise SwizzleError("admins_only")


async def async_people(hass: HomeAssistant) -> list[dict[str, Any]]:
    """The people who sign in here, by name. Not what Home Assistant uses itself, nor who was shut out."""
    users = [one for one in await hass.auth.async_get_users() if one.is_active and not one.system_generated]
    people = [{"id": one.id, "name": one.name or "", "admin": one.is_admin} for one in users]
    return sorted(people, key=lambda one: one["name"].casefold())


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


def marked_shared(func: Callable) -> Callable:
    """The same for an action, a switch or a button in a notification: what runs it asks (`check_shared`)."""
    return _mark(func, SHARED)


def own(func: Callable) -> Callable:
    """The caller's own pours and ratings: the handler checks what is theirs."""
    return _mark(func, OWN)


def reads(func: Callable) -> Callable:
    """Changes nothing."""
    return _mark(func, READS)


def admin(func: Callable) -> Callable:
    """A command for the home's admins only."""

    @wraps(func)
    async def handler(hass: HomeAssistant, connection: Any, msg: dict[str, Any]) -> None:
        try:
            check_admin(connection.user)
        except SwizzleError as err:
            send_error(connection, msg["id"], CODE, err.key)
            return
        await func(hass, connection, msg)

    return _mark(handler, ADMIN)
