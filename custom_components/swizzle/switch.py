"""An evening with guests at a bar, as a switch (SPEC §8d)."""

from __future__ import annotations

from typing import Any

from homeassistant.auth.models import User
from homeassistant.components.switch import SwitchEntity
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from . import SwizzleConfigEntry, access, evenings, happenings
from .bar_entity import BarEntity, async_for_each_bar
from .const import DOMAIN
from .messages import SwizzleError


async def async_setup_entry(
    hass: HomeAssistant, entry: SwizzleConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """One for each bar."""
    async_for_each_bar(hass, entry, async_add_entities, EveningSwitch)


class EveningSwitch(BarEntity, SwitchEntity):
    """On while an evening is on at the bar. It doesn't start the guest page, which is outside the login."""

    _platform = "switch"
    _attr_translation_key = "evening"

    @property
    def is_on(self) -> bool:
        return evenings.on_at(self._store.data, self._bar_id, dt_util.utcnow()) is not None

    async def _who(self) -> User | None:
        """Who turns it. A read-only user may not; an automation may."""
        user = await access.async_user(self.hass, self._context) if self._context else None
        try:
            access.check_shared(self._store.data["settings"], user)
        except SwizzleError as err:
            raise _refused(err) from err
        return user

    @access.marked_shared
    async def async_turn_on(self, **kwargs: Any) -> None:
        """Start one without a name or a menu. When one is on, nothing changes."""
        user, store, now = await self._who(), self._store, dt_util.utcnow()
        if self.is_on:
            return
        try:
            evening = evenings.save(store.data, {"bar_id": self._bar_id}, None, user and user.id, now)
        except SwizzleError as err:
            raise _refused(err) from err
        happenings.evening_started(store, evening)
        store.async_changed()

    @access.marked_shared
    async def async_turn_off(self, **kwargs: Any) -> None:
        """End the one that is on."""
        await self._who()
        if evening := evenings.on_at(self._store.data, self._bar_id, dt_util.utcnow()):
            happenings.end_evening(self._store, evening["id"])
            self._store.async_changed()


def _refused(err: SwizzleError) -> ServiceValidationError:
    return ServiceValidationError(
        translation_domain=DOMAIN, translation_key=err.key, translation_placeholders=err.placeholders or None
    )
