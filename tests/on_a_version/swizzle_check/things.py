"""A lamp and two phones to pick in a blueprint's form. Also used by tests/test_blueprints.py."""

from __future__ import annotations

from typing import Any

from homeassistant.components.light import ColorMode, LightEntity
from homeassistant.components.notify import NotifyEntity, NotifyEntityFeature
from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component


class Lamp(LightEntity):
    """Writes down what it is told: its brightness, or 0 when it is turned off."""

    _attr_should_poll = False
    _attr_supported_color_modes = {ColorMode.BRIGHTNESS}  # noqa: RUF012
    _attr_color_mode = ColorMode.BRIGHTNESS

    def __init__(self, name: str) -> None:
        self.entity_id, self._attr_name, self._attr_is_on, self.told = f"light.{name}", name, False, []

    async def async_turn_on(self, **kwargs: Any) -> None:
        self._attr_is_on = True
        self._attr_brightness = kwargs.get("brightness", self._attr_brightness or 255)
        self._tell(self._attr_brightness)

    async def async_turn_off(self, **kwargs: Any) -> None:
        self._attr_is_on = False
        self._tell(0)

    def _tell(self, brightness: int) -> None:
        self.told.append(brightness)
        self.async_write_ha_state()

    def reach(self, there: bool) -> None:
        self._attr_available = there
        self.async_write_ha_state()


class Phone(NotifyEntity):
    """Keeps what it is sent."""

    def __init__(self, name: str, titles: bool = True) -> None:
        self._attr_supported_features = NotifyEntityFeature.TITLE if titles else NotifyEntityFeature(0)
        self.entity_id, self._attr_name, self.got = f"notify.{name}", name, []

    async def async_send_message(self, message: str, title: str | None = None) -> None:
        self.got.append((title, message))


async def async_add(hass: HomeAssistant) -> tuple[Lamp, Phone, Phone]:
    lamp, phones = Lamp("lamp"), (Phone("blue"), Phone("green"))
    for domain, ours in (("light", [lamp]), ("notify", phones)):
        assert await async_setup_component(hass, domain, {})
        await hass.data[domain].async_add_entities(ours)
    return lamp, *phones
