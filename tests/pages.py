"""One guest page at a time, for the tests that are about what a page is and not about there being several.

Which page is which, and that they know nothing of each other, is in test_two_pages.py.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant

from custom_components.swizzle import guest


class OnePage:
    """The pages of a home as seen from one bar: the first, unless another is given."""

    def __init__(self, hass: HomeAssistant, place: str | None = None) -> None:
        self.pages: guest.GuestPages = hass.data[guest.KEY]
        self.place = place or next(iter(self.product.store.data["bars"]))

    def __getattr__(self, name: str) -> Any:
        return getattr(self.pages, name)

    async def start(self, options: dict[str, Any], **more: Any) -> None:
        await self.pages.start({"bar_id": self.place, **options}, **more)

    async def end(self) -> None:
        await self.pages.end(self.place)

    def running(self) -> dict[str, Any] | None:
        return self.pages.running(self.place)

    def links(self) -> dict[str, str] | None:
        return self.pages.links_at(self.place)

    def let_in(self, short: str) -> None:
        self.pages.let_in(short, self.place)

    def told(self) -> dict[str, Any] | None:
        """What the panel is told of this page."""
        return next((one for one in self.pages.overview()["pages"] if one["place"] == self.place), None)
