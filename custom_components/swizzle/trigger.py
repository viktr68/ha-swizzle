"""Swizzle's own triggers, picked by name in the automation editor (SPEC §8d)."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

import voluptuous as vol

from homeassistant.const import CONF_OPTIONS
from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.trigger import (
    NotTriggeredInfo,
    Trigger,
    TriggerActionRunner,
    TriggerConfig,
    TriggerNotTriggeredReporter,
)
from homeassistant.helpers.typing import ConfigType

from . import happenings
from .const import DOMAIN, EVENT_POUR_LOGGED, EVENT_WANT_READY, SIGNAL_HAPPENED
from .messages import SwizzleError
from .said import MAYBE, Said

type Listen = Callable[[HomeAssistant, Callable[[dict[str, Any]], None]], CALLBACK_TYPE]


class SwizzleTrigger(Trigger):
    """Something Swizzle tells of. What it can be narrowed to is a name or an id, looked up each time, since what
    it is the name of can be renamed."""

    listen: Listen
    says: str  # in the automation's trace
    narrowed_by: tuple[str, ...] = ("bar",)

    @classmethod
    async def async_validate_config(cls, hass: HomeAssistant, config: ConfigType) -> ConfigType:
        options = {vol.Optional(one): MAYBE for one in cls.narrowed_by}
        return vol.Schema({vol.Optional(CONF_OPTIONS, default=dict): options})(config)

    def __init__(self, hass: HomeAssistant, config: TriggerConfig) -> None:
        super().__init__(hass, config)
        self._options = {key: said for key, said in (config.options or {}).items() if said}

    async def async_attach_runner(
        self, run_action: TriggerActionRunner, did_not_trigger: TriggerNotTriggeredReporter | None = None
    ) -> CALLBACK_TYPE:
        @callback
        def told(what: dict[str, Any]) -> None:
            try:
                meant = self._is_meant(what)
            except SwizzleError as err:
                # A name that fits nothing, or several things. Not a guess: it is in the trace.
                if did_not_trigger is not None:
                    did_not_trigger(NotTriggeredInfo(reason=err.key, data={"message": str(err)}))
                return
            if meant:
                run_action(dict(what), self.says)

        return type(self).listen(self._hass, told)

    def _is_meant(self, what: dict[str, Any]) -> bool:
        if not self._options:
            return True
        if not (entries := self._hass.config_entries.async_loaded_entries(DOMAIN)):
            return False
        said = Said(entries[0].runtime_data.store, self._options)
        if said.get("bar") is not None:
            bar_id = said.bar(away=True)
            # What all bars share is at that one too.
            if what["bar_id"] not in (bar_id, None):
                return False
        return said.get("drink") is None or said.drink() == what["drink_id"]


def _happening(what: str) -> Listen:
    return staticmethod(lambda hass, told: async_dispatcher_connect(hass, SIGNAL_HAPPENED.format(what), told))


def _event(event_type: str) -> Listen:
    def listen(hass: HomeAssistant, told: Callable[[dict[str, Any]], None]) -> CALLBACK_TYPE:
        @callback
        def fired(event: Event) -> None:
            told(event.data)

        return hass.bus.async_listen(event_type, fired)

    return staticmethod(listen)


class OrderReceived(SwizzleTrigger):
    listen = _happening(happenings.ORDER_RECEIVED)
    says = "a guest asked for something"


class DrinkMade(SwizzleTrigger):
    listen = _event(EVENT_POUR_LOGGED)
    says = "a drink was made"
    narrowed_by = ("bar", "drink")


class EveningStarted(SwizzleTrigger):
    listen = _happening(happenings.EVENING_STARTED)
    says = "an evening started"


class EveningEnded(SwizzleTrigger):
    listen = _happening(happenings.EVENING_ENDED)
    says = "an evening ended"


class RanOut(SwizzleTrigger):
    listen = _happening(happenings.RAN_OUT)
    says = "something ran out"


class CloseToBestBefore(SwizzleTrigger):
    listen = _happening(happenings.CLOSE_TO_BEST_BEFORE)
    says = "something is close to its last good day"


class WantReady(SwizzleTrigger):
    listen = _event(EVENT_WANT_READY)
    says = "a drink on the Want to make list can be made"
    narrowed_by = ()


TRIGGERS: dict[str, type[Trigger]] = {
    happenings.ORDER_RECEIVED: OrderReceived,
    "drink_made": DrinkMade,
    happenings.EVENING_STARTED: EveningStarted,
    happenings.EVENING_ENDED: EveningEnded,
    happenings.RAN_OUT: RanOut,
    happenings.CLOSE_TO_BEST_BEFORE: CloseToBestBefore,
    "want_ready": WantReady,
}


async def async_get_triggers(hass: HomeAssistant) -> dict[str, type[Trigger]]:
    """Return Swizzle's triggers."""
    return TRIGGERS
