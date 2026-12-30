"""A scale in Home Assistant (SPEC §6a): read when somebody taps, and at no other time."""

from __future__ import annotations

from homeassistant.const import ATTR_UNIT_OF_MEASUREMENT, UnitOfMass
from homeassistant.core import HomeAssistant
from homeassistant.util.unit_conversion import MassConverter

from .messages import SwizzleError


def read(hass: HomeAssistant, entity_id: str | None) -> float:
    """What the scale shows, in grams whatever its own unit is."""
    if entity_id is None:
        raise SwizzleError("no_scale")
    state = hass.states.get(entity_id)
    unit = state.attributes.get(ATTR_UNIT_OF_MEASUREMENT) if state else None
    if state is None or unit not in MassConverter.VALID_UNITS:
        raise SwizzleError("scale_silent")
    try:
        grams = MassConverter.convert(float(state.state), unit, UnitOfMass.GRAMS)
    except ValueError as err:  # unknown or unavailable
        raise SwizzleError("scale_silent") from err
    if not 0 < grams < 100_000:  # not a number is neither
        raise SwizzleError("scale_nothing")
    return round(grams, 1)
