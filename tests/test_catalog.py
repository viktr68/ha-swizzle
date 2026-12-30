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
        assert set(record) <= {
            "id", "kind", "parent_id", "abv", "staple", "aliases", "glass", "serve", "fizzy", "foams",
            "from", "made", "flavoured", "density",
        }, record
        assert record.get("glass", "rocks") in catalog.GLASS_IDS
        assert record["kind"] in catalog.KINDS
        assert 0 <= record.get("abv", 0) <= 75
        if (parent := record.get("parent_id")) is not None:
            assert parent in seen, f"{record['id']}: its parent comes first, which also rules out a loop"
            assert catalog.INGREDIENTS[parent]["kind"] == record["kind"]
        seen.add(record["id"])
    assert {r["kind"] for r in raw} == set(catalog.KINDS)
    assert {r["id"] for r in raw if r.get("flavoured")} == {"citrus_vodka", "vanilla_vodka", "spiced_rum"}
    assert {r["id"] for r in raw if r.get("staple")} == {"water", "hot_water", "ice", "sugar", "salt"}


def test_what_is_made_from_what() -> None:
    made = {r["id"]: r for r in catalog.INGREDIENTS.values() if "from" in r or "made" in r}
    assert {"lemon_juice", "lime_juice", "simple_syrup", "egg_white", "sugar_cube"} <= set(made)
    for record in made.values():
        assert record["from"] and set(record["from"]) <= set(catalog.INGREDIENTS) - {record["id"]}
        # The panel has a text for each (frontend/src/i18n/en/made.ts).
        assert record["made"] in {"squeeze", "equal_parts", "two_to_one", "blend", "separate", "spoon"}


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
    # What a name is called one of, and what keeps its capital inside a sentence.
    assert set(names["one"]) | set(names["capital"]) <= set(catalog.INGREDIENTS)
    assert list(names["drinks"]) == list(catalog.DRINKS)
    assert set(names["versions"]) == {v["name"] for v in catalog.VERSIONS.values()}
    assert set(names["sources"]) == {v["source"] for v in catalog.VERSIONS.values()}
    assert set(names["glasses"]) == catalog.GLASS_IDS
    for part in ("one", "drinks", "versions", "sources", "glasses"):
        assert all(names[part].values())
        assert part == "one" or len(set(names[part].values())) == len(names[part])


def test_glasses() -> None:
    glasses = catalog.LISTS["glasses"]
    assert len(glasses) == len(catalog.GLASS_IDS) == 36
    for glass in glasses:
        assert glass["stand_in"] in catalog.GLASS_IDS - {glass["id"]}
        assert glass["group"] in ("mixed", "beer", "wine")
    assert set(catalog.LISTS["kind_glass"]) <= set(catalog.KINDS)
    assert set(catalog.LISTS["kind_glass"].values()) <= catalog.GLASS_IDS


def test_the_recipes() -> None:
    lists = catalog.LISTS
    assert len(catalog.DRINKS) == 119
    for drink in catalog.DRINKS.values():
        assert set(drink) == {"id", *catalog.DRINK_DEFAULTS}, drink["id"]
        assert drink["families"] and set(drink["families"]) <= set(lists["families"])
        assert drink["riff_of"] is None or drink["riff_of"] in catalog.DRINKS
        assert any(v["drink_id"] == drink["id"] for v in catalog.VERSIONS.values())
    for version in catalog.VERSIONS.values():
        assert set(version) == {"id", "drink_id", *catalog.VERSION_DEFAULTS}, version["id"]
        assert version["glass"] in catalog.GLASS_IDS
        assert version["method"] in lists["methods"]
        assert version["ice"] in lists["ice"]
        # No free text, so there is nothing to translate recipe by recipe (SPEC §4).
        assert version["notes"] is version["glass_text"] is None
        assert len(version["lines"]) >= 2
        for line in (*version["lines"], *version["garnish"]):
            assert set(line) == set(catalog.LINE_DEFAULTS), version["id"]
            assert line["ingredient_id"] in catalog.INGREDIENTS
            assert line["unit"] in lists["units"]
            assert line["how"] is None or line["how"] in lists["hows"]
            assert (line["amount"] is None) is (line["unit"] in catalog.NO_AMOUNT)
            assert line["amount"] is None or line["amount"] > 0
            assert line["note"] is line["item_id"] is None
        used = [line["ingredient_id"] for line in version["lines"]]
        assert len(used) == len(set(used)), version["id"]


def test_a_drink_without_alcohol_has_none() -> None:
    for version in catalog.VERSIONS.values():
        if "non_alcoholic" in catalog.DRINKS[version["drink_id"]]["families"]:
            for line in (*version["lines"], *version["garnish"]):
                assert not catalog.INGREDIENTS[line["ingredient_id"]].get("abv"), version["id"]


def test_language() -> None:
    assert catalog.names_for("sv-SE") is catalog.NAMES["sv"]
    assert catalog.names_for("de") is catalog.names_for("en-GB") is catalog.NAMES["en"]
