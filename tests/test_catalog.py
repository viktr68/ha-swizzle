"""The built-in ingredients: a sound tree, with a name in every language."""

from __future__ import annotations

from collections import Counter

import pytest

from custom_components.swizzle import catalog


def test_the_tree() -> None:
    raw = catalog._read("ingredients.json")
    assert len(raw) == len(catalog.INGREDIENTS) >= 200
    seen: set[str] = set()
    for record in raw:
        assert set(record) <= {"id", "kind", "parent_id", "abv", "staple", "aliases"}, record
        assert record["kind"] in catalog.KINDS
        assert 0 <= record.get("abv", 0) <= 75
        if (parent := record.get("parent_id")) is not None:
            assert parent in seen, f"{record['id']}: its parent comes first, which also rules out a loop"
            assert catalog.INGREDIENTS[parent]["kind"] == record["kind"]
        seen.add(record["id"])
    assert {r["kind"] for r in raw} == set(catalog.KINDS)
    assert {r["id"] for r in raw if r.get("staple")} == {"water", "ice", "sugar", "salt"}


def test_aliases_point_to_one_ingredient() -> None:
    aliases = [a.casefold() for r in catalog.INGREDIENTS.values() for a in r.get("aliases", [])]
    assert "angostura" in aliases
    assert len(aliases) == len(set(aliases))
    names = {n.casefold() for names in catalog.NAMES.values() for n in names["ingredients"].values()}
    assert not names & set(aliases)


def test_kinds_with_alcohol_say_how_much() -> None:
    for kind in ("spirit", "liqueur", "fortified_wine", "wine", "beer_cider"):
        assert all("abv" in r for r in catalog.INGREDIENTS.values() if r["kind"] == kind)


@pytest.mark.parametrize("lang", ["en", "sv"])
def test_names(lang: str) -> None:
    names = catalog.NAMES[lang]
    assert list(names["ingredients"]) == list(catalog.INGREDIENTS)
    assert names["first_bar"] and all(names["locations"])
    twice = [n for n, c in Counter(n.casefold() for n in names["ingredients"].values()).items() if c > 1]
    assert twice == []


def test_language() -> None:
    assert catalog.names_for("sv-SE") is catalog.NAMES["sv"]
    assert catalog.names_for("de") is catalog.names_for("en-GB") is catalog.NAMES["en"]
