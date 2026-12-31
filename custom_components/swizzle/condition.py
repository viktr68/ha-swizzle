"""Swizzle's own conditions, picked by name in the automation editor (SPEC §8d)."""

from __future__ import annotations

from typing import Any, Unpack

import voluptuous as vol

from homeassistant.const import CONF_OPTIONS
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConditionErrorMessage
from homeassistant.helpers.condition import Condition, ConditionCheckParams, ConditionConfig
from homeassistant.helpers.typing import ConfigType
from homeassistant.util import dt as dt_util

from . import can_make, evenings
from .const import DOMAIN
from .matching import Stock, on_hand
from .messages import SwizzleError, error_body
from .said import MAYBE, NAMED, Said


class SwizzleCondition(Condition):
    """A question about the bars. A name that fits nothing, or several things, is an error in the trace."""

    key: str
    asks: dict[Any, Any] = {}

    @classmethod
    async def async_validate_config(cls, hass: HomeAssistant, config: ConfigType) -> ConfigType:
        asks = {**cls.asks, vol.Optional("bar"): MAYBE}
        options = vol.Required(CONF_OPTIONS) if cls.asks else vol.Optional(CONF_OPTIONS, default=dict)
        return vol.Schema({options: asks})(config)

    def __init__(self, hass: HomeAssistant, config: ConditionConfig) -> None:
        super().__init__(hass, config)
        self._options = {key: said for key, said in (config.options or {}).items() if said}

    def _async_check(self, **kwargs: Unpack[ConditionCheckParams]) -> bool:
        if not (entries := self._hass.config_entries.async_loaded_entries(DOMAIN)):
            raise ConditionErrorMessage(self.key, error_body("not_loaded")["message"])
        said = Said(entries[0].runtime_data.store, self._options)
        try:
            bar_id = said.bar(away=True)
            # What stands at a bar that is put away can't be had, and no evening is on there.
            return self._is_so(said, [one for one in said.used if bar_id in (None, one)])
        except SwizzleError as err:
            raise ConditionErrorMessage(self.key, str(err)) from err

    def _is_so(self, said: Said, places: list[str]) -> bool:
        raise NotImplementedError


class EveningIsOn(SwizzleCondition):
    """An evening is on, at the bar named or at any."""

    key = f"{DOMAIN}.evening_is_on"

    def _is_so(self, said: Said, places: list[str]) -> bool:
        now = dt_util.utcnow()
        return any(evenings.on_at(said.data, one, now) for one in places)


class CanBeMade(SwizzleCondition):
    """A drink can be had now, also with a swap or from a bottle mixed ahead."""

    key = f"{DOMAIN}.can_be_made"
    asks = {vol.Required("drink"): NAMED}

    def _is_so(self, said: Said, places: list[str]) -> bool:
        return any(one["bar_id"] in places for one in can_make.places(said.store.matches, said.drink()))


class InStock(SwizzleCondition):
    """An ingredient or a bottle is at hand (SPEC §5): there, made from what is there, or a staple. Not what may
    stand in for it, which is something else."""

    key = f"{DOMAIN}.in_stock"
    asks = {vol.Required("item"): NAMED}

    def _is_so(self, said: Said, places: list[str]) -> bool:
        name = said.get("item")
        things = said.things(name)
        anywhere = things.items([*said.data["bars"], None])
        # Several bottles that go by the same name are one thing here; things by different names are not.
        named = [said.names.ingredient(one) for one in things.ingredients]
        if not named:
            named = list(dict.fromkeys(said.names.item(one) for one in anywhere))
        if len(named) > 1:
            raise SwizzleError("which_item", name=name, list=said.t.join(named, "or"))
        if things.only and not things.brand:
            stock = Stock(said.data)
            return any((way := stock.find(things.only, one)) is not None and not way.fetch for one in places)
        return bool(places) and any(on_hand(one) and one["bar_id"] in (*places, None) for one in anywhere)


CONDITIONS: dict[str, type[Condition]] = {
    "evening_is_on": EveningIsOn,
    "can_be_made": CanBeMade,
    "in_stock": InStock,
}


async def async_get_conditions(hass: HomeAssistant) -> dict[str, type[Condition]]:
    """Return Swizzle's conditions."""
    return CONDITIONS
