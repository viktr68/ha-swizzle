"""What is asked for by name, where nobody is there to be asked again: in an action, a trigger or a condition
(SPEC §8c, §8d). Names and ids both work, and a name that fits nothing or several things is refused."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol

from homeassistant.helpers import config_validation as cv

from . import find, mean, recipes, spoken
from .messages import SwizzleError
from .naming import Names
from .records import Record
from .storage import SwizzleData

SHARED_BAR = "shared"  # in the `bar` field: what all bars share

NAMED = vol.All(cv.string, vol.Strip, vol.Length(min=1, max=200))
# A field that was emptied in the editor is one that isn't used.
MAYBE = vol.Any(None, vol.All(cv.string, vol.Strip, vol.Length(max=200)))


class Said:
    """What was asked, and what the names in it mean."""

    def __init__(self, store: SwizzleData, fields: Mapping[str, Any]) -> None:
        self.store = store
        self.data = store.data
        self.fields = fields
        self.t = spoken.texts(store.hass, fields.get("language") or store.hass.config.language)
        self.names = Names(self.data, self.t.language)
        self.used = mean.in_use(self.data)

    def get(self, field: str) -> Any:
        return self.fields.get(field)

    # --- What the names mean. Written ones have to be right, give or take a plural. ---

    def drink(self) -> str:
        said = self.get("drink")
        found = mean.the_drinks(self.data, self.t.words, self.t.language, said, find.ALIKE)
        if not found:
            raise SwizzleError("drink_unknown", name=said)
        if len(found) > 1:
            raise SwizzleError("which_drink", name=said, list=self.t.join([self.names.drink(one) for one in found], "or"))
        return found[0]

    def version(self, drink_id: str) -> Record:
        """The one that is named, else the house version."""
        if (said := self.get("version")) is None:
            return recipes.house_version(self.data, drink_id)
        found = mean.the_versions(self.data, self.t.words, self.t.language, drink_id, said)
        if len(found) != 1:
            has = [self.names.version(one) for one in recipes.versions_of(self.data, drink_id)]
            raise SwizzleError("version_unknown", drink=self.names.drink(drink_id), list=self.t.join(has, "or"))
        return recipes.version(self.data, found[0])

    def bar(self, away: bool = False) -> str | None:
        """The bar that is named; None when none is. With `away` it may be one that is put away."""
        if (said := self.get("bar")) is None:
            return None
        found = mean.the_bars(self.data, self.t.words, said, find.ALIKE)
        if not found:
            raise SwizzleError("bar_unknown", name=said)
        used = [one for one in found if one in self.used] or (found if away else [])
        if not used:
            raise SwizzleError("bar_away", bar=self.names.bar(found[0]))
        if len(used) > 1:
            raise self.which_bar([*used])
        return used[0]

    def which_bar(self, places: list[str | None]) -> SwizzleError:
        named = [self.names.bar(one) if one else SHARED_BAR for one in places]
        return SwizzleError("which_bar", list=self.t.join(named, "or"))

    def things(self, said: str) -> mean.Things:
        things = mean.Things(self.data, self.t.words, self.t.language, said, find.ALIKE)
        if not things:
            raise SwizzleError("item_unknown", name=said)
        return things

    def item(self) -> Record:
        """The one item that is named, at the bar that is named or at any in use."""
        said = self.get("item")
        if said in self.data["items"]:
            return self.data["items"][said]
        if self.get("bar") == SHARED_BAR:
            places: list[str | None] = [None]
        else:
            places = [one] if (one := self.bar()) else [*self.used, None]
        if not (items := self.things(said).items(places)):
            raise SwizzleError("item_unknown", name=said)
        return self.one_of(said, items)

    def one_of(self, said: str, items: list[Record]) -> Record:
        try:
            return mean.the_one(self.names, self.t.words, said, items)
        except mean.Several as err:
            if err.bars:
                raise self.which_bar(err.bars) from err
            if len(err.named) == 1:
                raise SwizzleError("several_alike", name=err.named[0]) from err
            raise SwizzleError("which_item", name=said, list=self.t.join(err.named, "or")) from err
