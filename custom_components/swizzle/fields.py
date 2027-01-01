"""What the fields of a record may hold: for the websocket commands, and for a file that is imported."""

from __future__ import annotations

from collections.abc import Callable
from datetime import date, datetime
from typing import Any

import voluptuous as vol

from . import bars, blinds, bottling, catalog, collected, homemade, menus, plans, pours, recipes


def text(longest: int) -> Callable[[Any], str | None]:
    """Text without space around it; nothing left is no text."""

    def check(value: Any) -> str | None:
        if value is None:
            return None
        if not isinstance(value, str):
            raise vol.Invalid("expected text")
        if len(value := value.strip()) > longest:
            raise vol.Invalid(f"longer than {longest} characters")
        return value or None

    return check


def day(value: Any) -> str | None:
    """A date as YYYY-MM-DD, or none."""
    if value is None:
        return None
    try:
        return date.fromisoformat(value).isoformat()
    except (TypeError, ValueError) as err:
        raise vol.Invalid("expected a date") from err


def whole(low: int, high: int) -> Callable[[Any], int]:
    """A whole number. (To Python, true is one too.)"""

    def check(value: Any) -> int:
        if not isinstance(value, int) or isinstance(value, bool) or not low <= value <= high:
            raise vol.Invalid(f"expected a whole number from {low} to {high}")
        return value

    return check


def moment(value: Any) -> str | None:
    """A date and time with its time zone, kept in UTC, or none."""
    if value is None:
        return None
    try:
        when = datetime.fromisoformat(value)
    except (TypeError, ValueError) as err:
        raise vol.Invalid("expected a date and time") from err
    if when.tzinfo is None:
        raise vol.Invalid("expected a time zone")
    return pours.utc(when)


def above_zero(most: float) -> Callable[[Any], float]:
    """A number above 0. (To Python, true is one too.)"""

    def check(value: Any) -> float:
        if not isinstance(value, int | float) or isinstance(value, bool) or not 0 < value <= most:
            raise vol.Invalid(f"expected a number above 0, up to {most}")
        return value

    return check


ID = vol.All(str, vol.Length(min=1, max=64))
NAME = text(80)
ABV = vol.Any(None, vol.All(vol.Coerce(float), vol.Range(0, 100)))

SIZE = above_zero(50_000)  # ml: a keg is the biggest thing at a bar
GRAMS = above_zero(100_000)
LEFT = vol.Any(0, SIZE)

# How something is served as it is (SPEC §4a): each once, in the order they are shown.
WAYS = vol.Any(None, vol.All([vol.In(catalog.WAYS)], lambda said: [one for one in catalog.WAYS if one in said]))

ITEM_FIELDS = {
    vol.Optional("bar_id"): vol.Any(None, ID),
    vol.Optional("ingredient_id"): ID,
    vol.Optional("label"): NAME,
    vol.Optional("producer"): NAME,
    vol.Optional("vintage"): vol.Any(None, whole(1800, 2200)),
    vol.Optional("abv"): ABV,
    vol.Optional("status"): vol.In(bars.STATUSES),
    vol.Optional("spares"): whole(0, 999),
    vol.Optional("count"): vol.Any(None, whole(0, 9999)),
    vol.Optional("size_ml"): vol.Any(None, SIZE),
    vol.Optional("remaining_ml"): vol.Any(None, LEFT),
    vol.Optional("empty_g"): vol.Any(None, GRAMS),
    vol.Optional("full_g"): vol.Any(None, GRAMS),
    vol.Optional("amount_at"): moment,
    vol.Optional("bought_on"): day,
    vol.Optional("opened_on"): day,
    vol.Optional("best_before"): day,
    vol.Optional("not_first"): bool,
    vol.Optional("homemade"): bool,
    vol.Optional("location"): vol.Any(None, ID),
    vol.Optional("serve"): bool,
    vol.Optional("glass"): vol.In([None, *catalog.GLASS_IDS, recipes.OTHER]),
    vol.Optional("glass_text"): NAME,
    vol.Optional("notes"): text(2000),
    vol.Optional("off_menu"): bool,
    vol.Optional("unmixed"): bool,
    vol.Optional("ways"): WAYS,
}


def amount(value: Any) -> float | int | None:
    """How much of something, exactly as entered (SPEC §4); none for "top up"."""
    if value is None:
        return None
    if not isinstance(value, int | float) or isinstance(value, bool) or not 0 < value <= 10000:
        raise vol.Invalid("expected an amount above 0")
    return value


GLASS = vol.In([*catalog.GLASS_IDS, recipes.OTHER])

LINE = {
    vol.Required("ingredient_id"): ID,
    vol.Optional("amount"): amount,
    vol.Optional("unit"): vol.In(catalog.LISTS["units"]),
    vol.Optional("how"): vol.In([None, *catalog.LISTS["hows"]]),
    vol.Optional("optional"): bool,
    vol.Optional("item_id"): vol.Any(None, ID),
    vol.Optional("note"): NAME,
}
VERSION_FIELDS = {
    vol.Optional("name"): NAME,
    vol.Optional("source"): text(200),
    vol.Optional("method"): vol.In(catalog.LISTS["methods"]),
    vol.Optional("glass"): GLASS,
    vol.Optional("glass_text"): NAME,
    vol.Optional("ice"): vol.In(catalog.LISTS["ice"]),
    vol.Optional("serves"): whole(1, 100),
    vol.Optional("lines"): vol.All([LINE], vol.Length(max=40)),
    vol.Optional("garnish"): vol.All([LINE], vol.Length(max=20)),
    vol.Optional("notes"): text(5000),
}
# As ISO 3166 has them. The panel says their names in the user's language (SPEC §4).
COUNTRIES = frozenset(code for codes in catalog.LISTS["countries"].values() for code in codes)
DRINK_FIELDS = {
    vol.Optional("name"): NAME,
    vol.Optional("aliases"): vol.All([vol.All(NAME, vol.NotIn([None]))], vol.Length(max=20)),
    vol.Optional("families"): vol.All([vol.In(catalog.LISTS["families"])], vol.Unique()),
    vol.Optional("occasions"): vol.All([vol.In(catalog.LISTS["occasions"])], vol.Unique()),
    vol.Optional("origins"): vol.All([vol.In(COUNTRIES)], vol.Unique(), vol.Length(max=5)),
    vol.Optional("riff_of"): vol.Any(None, ID),
}


def stars(value: Any) -> float | None:
    """One to five stars with halves; half a star is the least."""
    if value is None:
        return None
    if not isinstance(value, int | float) or isinstance(value, bool) or value * 2 not in range(1, 11):
        raise vol.Invalid("expected stars from 0.5 to 5 in halves")
    return value


POUR_FIELDS = {
    vol.Optional("version_id"): ID,
    vol.Optional("made_on"): vol.All(moment, vol.NotIn([None])),
    vol.Optional("servings"): whole(1, 100),
    vol.Optional("serving"): vol.In(pours.SERVINGS),
    vol.Optional("for"): NAME,
    vol.Optional("notes"): text(5000),
    vol.Optional("changes"): vol.Any(
        None,
        {
            vol.Required("lines"): vol.All([LINE], vol.Length(max=40)),
            vol.Optional("garnish"): vol.All([LINE], vol.Length(max=20)),
        },
    ),
}

# How many are left in a batch, and where it stands (SPEC §7d).
BATCH_FIELDS = {
    vol.Optional("left"): whole(0, bottling.MOST),
    vol.Optional("bar_id"): vol.Any(None, ID),
    vol.Optional("location"): vol.Any(None, ID),
    vol.Optional("notes"): text(5000),
}
PART_WATER = vol.Any(0, above_zero(bottling.MOST_WATER))

MENU_FIELDS = {
    vol.Optional("name"): NAME,
    vol.Optional("entries"): vol.All([{vol.Optional(key): vol.Any(None, ID) for key in menus.KEYS}], vol.Length(max=menus.MOST)),
    vol.Optional("bar_id"): vol.Any(None, ID),
    vol.Optional("only_makeable"): bool,
    vol.Optional("notes"): text(5000),
}
COLLECTION_FIELDS = {
    vol.Optional("name"): NAME,
    vol.Optional("note"): text(5000),
    vol.Optional("drink_ids"): vol.All([ID], vol.Length(max=collected.MOST)),
}
EVENING_FIELDS = {
    vol.Optional("name"): NAME,
    vol.Optional("bar_id"): ID,
    vol.Optional("menu_id"): vol.Any(None, ID),
    vol.Optional("started_at"): vol.All(moment, vol.NotIn([None])),
    vol.Optional("ended_at"): moment,
    vol.Optional("notes"): text(5000),
}
PLAN_FIELDS = {
    vol.Optional("name"): NAME,
    vol.Optional("bar_id"): ID,
    vol.Optional("starts_at"): vol.All(moment, vol.NotIn([None])),
    vol.Optional("guests"): whole(1, plans.MOST_GUESTS),
    vol.Optional("entries"): vol.All(
        [
            {
                **{vol.Optional(key): vol.Any(None, ID) for key in menus.KEYS},
                vol.Optional("count"): vol.Any(None, whole(0, plans.MOST_OF_ONE)),
                vol.Optional("on_menu"): bool,
            }
        ],
        vol.Length(max=menus.MOST),
    ),
    vol.Optional("notes"): text(5000),
}

BLIND_FIELDS = {
    vol.Optional("name"): NAME,
    vol.Optional("bar_id"): ID,
    vol.Required("numbers"): vol.All(
        [{vol.Optional("version_id"): vol.Any(None, ID), vol.Optional("item_id"): vol.Any(None, ID)}],
        vol.Length(max=max(blinds.MOST.values())),
    ),
}
SCORES = vol.All([stars], vol.Length(max=max(blinds.MOST.values())))


def _degrees(value: Any) -> float:
    if not isinstance(value, int | float) or isinstance(value, bool) or not -10 <= value <= 80:
        raise vol.Invalid("expected °C from -10 to 80")
    return round(float(value), 1)


def _from_and_to(value: list[float]) -> list[float]:
    if value[0] > value[1]:
        raise vol.Invalid("expected the lower one first")
    return value


# How cold something is served, from and to in °C. Up to what sake is warmed to, and then some.
SERVE_C = vol.All([_degrees], vol.Length(min=2, max=2), _from_and_to)
THERMOMETER = vol.All(str, vol.Match(r"^sensor\.[a-z0-9_]{1,200}\Z"))
KEEPS = whole(0, 3650)  # days; 0: it just keeps
# How the household makes something itself (SPEC §6d).
HOMEMADE = {
    vol.Required("lines"): vol.All(
        [
            {
                vol.Required("ingredient_id"): ID,
                vol.Required("amount"): vol.All(amount, vol.NotIn([None])),
                vol.Required("unit"): vol.In(homemade.UNITS),
            }
        ],
        vol.Length(max=homemade.MOST_LINES),
    ),
    vol.Required("makes_ml"): SIZE,
    vol.Optional("fresh_days"): vol.Any(None, KEEPS),
    vol.Optional("steps"): vol.All([vol.All(text(500), vol.NotIn([None]))], vol.Length(max=homemade.MOST_STEPS)),
}
SWAPS = vol.All([ID], vol.Length(max=20), vol.Unique())
