"""The built-in ingredients: a sound tree, with a name in every language."""

from __future__ import annotations

from collections import Counter
import re

import pytest

from custom_components.swizzle import catalog, recipes
from custom_components.swizzle.fields import COUNTRIES


def test_the_tree() -> None:
    raw = catalog._read("ingredients.json")
    assert len(raw) == len(catalog.INGREDIENTS) >= 200
    seen: set[str] = set()
    for record in raw:
        assert set(record) <= {
            "id", "kind", "parent_id", "abv", "staple", "aliases", "glass", "serve", "fizzy", "foams",
            "from", "made", "flavoured", "density", "fresh_days", "fresh_from", "tastes", "picture", "serve_c", "ways", "mix",
            "homemade",
        }, record
        assert record.get("glass", "rocks") in catalog.GLASS_IDS
        assert record["kind"] in catalog.KINDS
        assert 0 <= record.get("abv", 0) <= 75
        assert isinstance(record.get("fresh_days", 0), int) and 0 <= record.get("fresh_days", 0) <= 3650
        low, high = record.get("serve_c", (0, 0))
        assert -18 <= low <= high <= 25
        assert record.get("ways", ["neat"]) and record.get("ways", []) == [w for w in catalog.WAYS if w in record.get("ways", [])]
        assert record.get("fresh_from", "opened") in ("opened", "bought")
        if (parent := record.get("parent_id")) is not None:
            assert parent in seen, f"{record['id']}: its parent comes first, which also rules out a loop"
            assert catalog.INGREDIENTS[parent]["kind"] == record["kind"]
        seen.add(record["id"])
    assert {r["kind"] for r in raw} == set(catalog.KINDS)
    assert {r["id"] for r in raw if r.get("flavoured")} == {"citrus_vodka", "vanilla_vodka", "spiced_rum"}
    assert {r["id"] for r in raw if r.get("staple")} == {"water", "hot_water", "ice", "sugar", "salt"}


def test_every_ingredient_has_a_picture_name() -> None:
    """Its own, or that of what is above it (SPEC §4c). That there is no file without one is for the panel's
    tests, beside those of the glasses."""

    def picture(record: dict[str, str]) -> str:
        return record.get("picture") or picture(catalog.INGREDIENTS[record["parent_id"]])

    named = {one: picture(record) for one, record in catalog.INGREDIENTS.items()}
    assert all(re.fullmatch(r"[a-z]+(_[a-z]+)*", name) for name in named.values())
    assert (named["islay_scotch"], named["blanco_tequila"], named["cachaca"]) == ("whiskey", "tequila", "white_rum")
    # Said only where it is another than that of what is above it.
    for record in catalog.INGREDIENTS.values():
        if "picture" in record and record.get("parent_id"):
            assert named[record["parent_id"]] != record["picture"], record["id"]


def test_the_studio_pictures(monkeypatch) -> None:
    """SPEC §4d. That each is there in both sizes is for the panel's tests."""
    names = {one["picture"] for one in catalog.DRINKS.values() if "picture" in one}
    # It names another drink, that has its own: never one that names a third.
    assert all("picture" not in catalog.DRINKS[name] for name in names)
    assert all(one.get("picture") != one["id"] for one in catalog.DRINKS.values())
    # Shared only by drinks that look the same: the same glass, ice and garnish.
    look = {
        one: (v["glass"], v["ice"], {g["ingredient_id"] for g in v["garnish"]})
        for one in catalog.DRINKS
        for v in [catalog.VERSIONS[f"{one}.classic"]]
    }
    sharing = {one["id"]: one["picture"] for one in catalog.DRINKS.values() if "picture" in one}
    assert sharing and all(look[one] == look[other] for one, other in sharing.items())
    assert catalog.STUDIO_PICTURES
    assert catalog.STUDIO_PICTURES <= {one.get("picture", one["id"]) for one in catalog.DRINKS.values()}

    monkeypatch.setattr(catalog, "STUDIO_PICTURES", frozenset({"bloody_mary", "virgin_mojito"}))
    monkeypatch.setitem(catalog.DRINKS, "virgin_mary", {**catalog.DRINKS["virgin_mary"], "picture": "bloody_mary"})
    monkeypatch.setitem(catalog.DRINKS, "virgin_mojito", {**catalog.DRINKS["virgin_mojito"], "picture": "mojito"})
    found = {one: recipes.studio_picture(one) for one in ("bloody_mary", "virgin_mary", "virgin_mojito", "negroni", "of the household")}
    # The one it names, and nothing where that isn't there yet; nothing either for what isn't built in.
    assert found == {"bloody_mary": "bloody_mary", "virgin_mary": "bloody_mary", "virgin_mojito": None, "negroni": None, "of the household": None}


def test_what_is_made_from_what() -> None:
    made = {r["id"]: r for r in catalog.INGREDIENTS.values() if "from" in r or "made" in r}
    assert {"lemon_juice", "lime_juice", "simple_syrup", "egg_white", "sugar_cube"} <= set(made)
    for record in made.values():
        assert record["from"] and set(record["from"]) <= set(catalog.INGREDIENTS) - {record["id"]}
        # The panel has a text for each (frontend/src/i18n/en/made.ts).
        assert record["made"] in {"squeeze", "equal_parts", "two_to_one", "blend", "separate", "spoon"}


def test_every_mix_has_its_drink() -> None:
    """A version with a ready-made mix comes after the classic, and takes one mix (SPEC §11)."""
    mixes = {r["id"] for r in catalog.INGREDIENTS.values() if r.get("mix")}
    assert set(catalog.WITH_MIX.values()) == mixes and len(mixes) == len(catalog.WITH_MIX) == 6
    for version_id, mix in catalog.WITH_MIX.items():
        version = catalog.VERSIONS[version_id]
        # The one for an Old Fashioned is a concentrate, and keeps in a bottle as a syrup does.
        assert catalog.INGREDIENTS[mix]["kind"] == ("syrup" if mix == "old_fashioned_mix" else "mixer")
        assert version["source"] == "common"
        first = next(v for v in catalog.VERSIONS.values() if v["drink_id"] == version["drink_id"])
        assert first["name"] == "classic"
        assert sum(line["ingredient_id"] in mixes for line in version["lines"]) == 1


def test_tastes() -> None:
    names = ["sour", "sweet", "bitter", "herbal", "fruity", "spicy", "smoky", "creamy"]
    assert catalog.INGREDIENTS["campari"]["tastes"]["bitter"] == 3
    for record in catalog.INGREDIENTS.values():
        if (tastes := record.get("tastes")) is not None:
            # In one order, and only what there is to taste.
            assert tastes and list(tastes) == [name for name in names if name in tastes], record
            assert all(isinstance(n, int) and 1 <= n <= 3 for n in tastes.values()), record


def test_aliases_point_to_one_ingredient() -> None:
    aliases = [a.casefold() for r in catalog.INGREDIENTS.values() for a in r.get("aliases", [])]
    assert "angostura" in aliases
    assert len(aliases) == len(set(aliases))
    # A name can only be an alias of its own ingredient: genever is "Jenever" in Dutch.
    owner = {a.casefold(): r["id"] for r in catalog.INGREDIENTS.values() for a in r.get("aliases", [])}
    for language, names in catalog.NAMES.items():
        for ingredient_id, name in names["ingredients"].items():
            assert owner.get(name.casefold(), ingredient_id) == ingredient_id, (language, name)


def test_kinds_with_alcohol_say_how_much() -> None:
    for kind in ("spirit", "liqueur", "fortified_wine", "wine", "beer_cider"):
        assert all("abv" in r for r in catalog.INGREDIENTS.values() if r["kind"] == kind)


@pytest.mark.parametrize("lang", ["en", "sv", "es", "de", "fr", "nl", "it"])
def test_names(lang: str) -> None:
    names = catalog.NAMES[lang]
    assert list(names["ingredients"]) == list(catalog.INGREDIENTS)
    assert list(names) == list(catalog.NAMES["en"])
    assert names["first_bar"] and names["guest_title"] and names["tag_open"]
    # What stands in a notification (SPEC §8d).
    assert "{bar}" in names["order_text_bar"] and names["order_text"]
    assert all(names[f"order_{one}"] for one in ("made", "served", "done", "decline"))
    assert len(names["locations"]) == 3 and all(names["locations"])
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
    assert len(catalog.DRINKS) == 255
    for drink in catalog.DRINKS.values():
        assert set(drink) - {"picture"} == {"id", *catalog.DRINK_DEFAULTS}, drink["id"]
        assert drink["families"] and set(drink["families"]) <= set(lists["families"])
        assert set(drink["occasions"]) <= set(lists["occasions"])
        assert len(drink["occasions"]) == len(set(drink["occasions"]))
        assert drink["origins"] == sorted(set(drink["origins"])) and len(drink["origins"]) <= 5
        assert set(drink["origins"]) <= COUNTRIES, drink["id"]
        assert len(drink["aliases"]) == len({alias.casefold() for alias in drink["aliases"]})
        assert drink["riff_of"] is None or drink["riff_of"] in catalog.DRINKS
        assert any(v["drink_id"] == drink["id"] for v in catalog.VERSIONS.values())
    for version in catalog.VERSIONS.values():
        assert set(version) == {"id", "drink_id", *catalog.VERSION_DEFAULTS}, version["id"]
        assert version["glass"] in catalog.GLASS_IDS
        assert version["method"] in lists["methods"]
        assert version["ice"] in lists["ice"]
        assert isinstance(version["serves"], int) and 1 <= version["serves"] <= 100
        assert version["source"] in ("iba", "common")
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


def test_the_fixed_keys_stay() -> None:
    """Keys that the user's data and other integrations rely on (SPEC §4): added to, never changed."""
    lists = catalog.LISTS
    assert lists["occasions"] == ["welcome", "before_dinner", "after_dinner", "brunch", "summer", "winter"]
    assert lists["families"][-2:] == ["shot", "non_alcoholic"]
    assert lists["methods"] == ["shake", "stir", "build", "blend", "muddle", "swizzle", "throw", "heat"]
    assert lists["hows"] == ["muddle", "float", "rim", "drop", "beside"]


def test_shots_and_welcome_drinks() -> None:
    """Shots, and an occasion that is not a family (SPEC §4, §11)."""
    drinks = catalog.DRINKS
    shots = {d["id"] for d in drinks.values() if "shot" in d["families"]}
    assert len(shots) == 20 and {"b_52", "jagerbomb", "hot_shot", "kopstootje", "slippery_nipple"} <= shots
    welcome = {d["id"] for d in drinks.values() if "welcome" in d["occasions"]}
    assert len(welcome) == 36
    assert {"bellini", "mimosa", "rossini", "glogg", "virgin_bellini", "fruit_punch"} <= welcome
    # A welcome drink keeps its family, and a shot is not one.
    assert "spritz" in drinks["bellini"]["families"] and not shots & welcome
    assert sum("non_alcoholic" in drinks[one]["families"] for one in welcome) == 4
    # Buck's Fizz is a way to make a Mimosa, not a drink of its own.
    assert "bucks_fizz" not in drinks and catalog.VERSIONS["mimosa.bucks_fizz"]["drink_id"] == "mimosa"


def test_every_occasion_has_its_drinks() -> None:
    """A filter for each, so each has drinks, and no family says the same (SPEC §4)."""
    drinks = catalog.DRINKS.values()
    known = catalog.LISTS["occasions"]
    assert {one for d in drinks for one in d["occasions"]} == set(known)
    for drink in drinks:
        assert drink["occasions"] == [one for one in known if one in drink["occasions"]], drink["id"]
    marked = {one: {d["id"] for d in drinks if one in d["occasions"]} for one in known}
    assert {one: len(ids) for one, ids in marked.items()} == {
        "welcome": 36, "before_dinner": 36, "after_dinner": 16, "brunch": 12, "summer": 43, "winter": 11
    }  # fmt: skip
    for family in catalog.LISTS["families"]:
        assert {d["id"] for d in drinks if family in d["families"]} not in marked.values()
    assert not marked["before_dinner"] & marked["after_dinner"]
    # Without alcohol it is still for the same occasion.
    for one, drink_id, virgin in (
        ("before_dinner", "hugo_spritz", "virgin_hugo"),
        ("brunch", "bloody_mary", "virgin_mary"),
        ("summer", "pina_colada", "virgin_pina_colada"),
        ("winter", "glogg", "virgin_glogg"),
    ):
        assert {drink_id, virgin} <= marked[one]


def test_where_drinks_are_from() -> None:
    """Only what is well established (SPEC §4)."""
    from_ = {d["id"]: d["origins"] for d in catalog.DRINKS.values()}
    parts = catalog.LISTS["countries"]
    assert sum(map(len, parts.values())) == len(COUNTRIES) and all(re.fullmatch(r"[A-Z]{2}", one) for one in COUNTRIES)
    assert all(re.fullmatch(r"\d{3}", part) for part in parts)
    assert (sum(map(bool, from_.values())), len({one for codes in from_.values() for one in codes})) == (177, 35)
    assert (from_["negroni"], from_["pisco_sour"], from_["moscow_mule"], from_["mimosa"]) == (["IT"], ["CL", "PE"], ["US"], [])
    for drink_id, virgin in (("mojito", "virgin_mojito"), ("glogg", "virgin_glogg"), ("bellini", "virgin_bellini")):
        assert from_[drink_id] == from_[virgin] != []


def test_a_bowl_or_a_pot_serves_more_than_one() -> None:
    many = {v["drink_id"] for v in catalog.VERSIONS.values() if v["serves"] > 1}
    assert many == {
        "rum_punch", "fruit_punch", "glogg", "mulled_wine", "virgin_glogg",
        "agua_de_valencia", "cola_de_mono", "navegado", "canelazo", "coquito",
    }  # fmt: skip
    for version in catalog.VERSIONS.values():
        if version["method"] == "heat":
            assert version["serves"] > 1 and version["ice"] == "none", version["id"]


def test_what_is_dropped_in_or_served_beside() -> None:
    hows = {
        (v["drink_id"], line["ingredient_id"]): line["how"]
        for v in catalog.VERSIONS.values()
        for line in v["lines"]
        if line["how"] in ("drop", "beside")
    }
    assert hows[("jagerbomb", "jagermeister")] == "drop"
    assert hows[("boilermaker", "beer")] == hows[("pickleback", "pickle_brine")] == "beside"
    # Only a line is dropped in or served beside; a garnish is neither.
    assert not any(g["how"] in ("drop", "beside") for v in catalog.VERSIONS.values() for g in v["garnish"])
    # Something is always in the glass itself.
    for version in catalog.VERSIONS.values():
        assert any(line["how"] not in ("drop", "beside") for line in version["lines"]), version["id"]


def test_no_name_that_the_spec_rules_out() -> None:
    """SPEC §11: no offensive names, so the shot of whiskey and Irish cream dropped into stout is the Irish Slammer.
    An explicit name is not an offensive one: the two shots with "nipple" in the name are in."""
    for names in catalog.NAMES.values():
        said = [*names["drinks"].values(), *(a for d in catalog.DRINKS.values() for a in d["aliases"])]
        assert not [name for name in said if "car bomb" in name.casefold()]
    assert {"slippery_nipple", "buttery_nipple", "irish_slammer"} <= set(catalog.DRINKS)


def test_a_drink_without_alcohol_has_none() -> None:
    for version in catalog.VERSIONS.values():
        if "non_alcoholic" in catalog.DRINKS[version["drink_id"]]["families"]:
            for line in (*version["lines"], *version["garnish"]):
                assert not catalog.INGREDIENTS[line["ingredient_id"]].get("abv"), version["id"]


def test_language() -> None:
    assert catalog.names_for("sv-SE") is catalog.NAMES["sv"]
    assert catalog.names_for("es-419") is catalog.names_for("es") is catalog.NAMES["es"]
    assert catalog.names_for("pl") is catalog.names_for("en-GB") is catalog.NAMES["en"]
    assert set(catalog.NAMES) == {"en", "sv", "es", "de", "fr", "nl", "it"}
