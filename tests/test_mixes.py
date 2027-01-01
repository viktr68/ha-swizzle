"""Ready-made mixes (SPEC §5, §11), with all the built-in recipes there are."""

from __future__ import annotations

from typing import Any

from custom_components.swizzle import catalog, matching
from tests.test_matching import HERE, OTHER, _add, data  # noqa: F401


def _at(data, version_id: str) -> dict[str, Any]:
    return matching.matches(data)["bars"][HERE]["versions"][version_id]


def _next(data) -> dict[str, dict[str, Any]]:
    return {one["ingredient_id"]: one for one in matching.matches(data)["buy_next"]}


def _best(data, drink_id: str) -> tuple[str, str, int]:
    found = matching.matches(data)
    one = found["drinks"][drink_id]
    return one["at"][0]["version_id"], one["state"], one["short"]


def test_a_mix_at_home_makes_the_drink(data) -> None:
    _add(data, "vodka", "bloody_mary_mix")
    assert _best(data, "bloody_mary") == ("bloody_mary.with_mix", "ready", 0)
    # It is no tomato juice: another drink with that still lacks it.
    assert _at(data, "virgin_mary.classic")["state"] == "short"


def test_a_mix_that_nobody_has_is_never_asked_for(data) -> None:
    _add(data, "vodka", "tequila", "white_rum", "bourbon", "soda_water")
    found = matching.matches(data)
    assert not {one["ingredient_id"] for one in found["buy_next"]} & set(catalog.WITH_MIX.values())
    assert not {vid for one in found["buy_next"] for vid in one["versions"]} & set(catalog.WITH_MIX)
    version_id, state, short = _best(data, "bloody_mary")
    assert (version_id, state) == ("bloody_mary.classic", "short") and short > 1
    # Its own page still says what it takes.
    assert _at(data, "bloody_mary.with_mix")["buy"] == ["bloody_mary_mix"]


def test_what_goes_with_a_mix_at_home_is_asked_for(data) -> None:
    _add(data, "margarita_mix", bar=OTHER)
    assert "margarita.with_mix" in _next(data)["tequila"]["versions"]
    assert _best(data, "margarita") == ("margarita.with_mix", "short", 1)


def test_a_mix_is_asked_for_where_it_is_the_house_version(data) -> None:
    _add(data, "vodka")
    data["drink_overrides"]["bloody_mary"] = {"house_version_id": "bloody_mary.with_mix"}
    assert _next(data)["bloody_mary_mix"]["versions"] == ["bloody_mary.with_mix"]
    assert _best(data, "bloody_mary") == ("bloody_mary.with_mix", "short", 1)


def test_the_classic_goes_first_where_both_can_be_made(data) -> None:
    # Lemons and sugar are a sour mix as well.
    _add(data, "bourbon", "lemon")
    assert _at(data, "whiskey_sour.with_mix")["state"] == "ready"
    assert _best(data, "whiskey_sour")[0] == "whiskey_sour.classic"
