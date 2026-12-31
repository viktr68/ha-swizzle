"""Drinks and versions: the rules (SPEC §3, §4, §4b), without Home Assistant."""

from __future__ import annotations

from copy import deepcopy
from typing import Any

import pytest

from custom_components.swizzle import bars, catalog, recipes
from custom_components.swizzle.messages import SwizzleError
from custom_components.swizzle.storage import empty_data

NEGRONI = "negroni.classic"


@pytest.fixture
def data() -> dict[str, Any]:
    data = empty_data()
    assert bars.ensure_start(data, "en")
    return data


def _refused(key: str):
    return pytest.raises(SwizzleError, check=lambda err: err.key == key)


def _line(ingredient_id: str = "gin", amount: float | None = 30, **more: Any) -> dict[str, Any]:
    return {"ingredient_id": ingredient_id, "amount": amount, **more}


def _version(**more: Any) -> dict[str, Any]:
    return {"name": "House", "glass": "rocks", "lines": [_line()], **more}


def _drink(data, name: str = "Mine", **more: Any) -> dict[str, Any]:
    return recipes.add_drink(data, {"name": name, **more}, _version(), "u1")


# --- Versions ---


def test_a_tweak_of_a_built_in_is_a_version_of_the_same_drink(data) -> None:
    before = deepcopy(catalog.VERSIONS)
    tweak = recipes.add_version(data, "negroni", _version(based_on=NEGRONI, name="Drier"), "u1")
    assert (tweak["drink_id"], tweak["based_on"], tweak["created_by"]) == ("negroni", NEGRONI, "u1")
    assert [v["id"] for v in recipes.versions_of(data, "negroni")] == [NEGRONI, tweak["id"]]
    assert data["drinks"] == {}
    recipes.save_version(data, tweak["id"], {"lines": [_line("campari", 25)], "notes": "Better"})
    assert (tweak["name"], tweak["lines"][0]["ingredient_id"], tweak["notes"]) == ("Drier", "campari", "Better")
    assert catalog.VERSIONS == before


def test_a_built_in_is_never_changed(data) -> None:
    for refused in (
        lambda: recipes.save_version(data, NEGRONI, {"name": "x"}),
        lambda: recipes.delete_version(data, NEGRONI),
        lambda: recipes.save_drink(data, "negroni", {"name": "x"}),
        lambda: recipes.delete_drink(data, "negroni"),
    ):
        with _refused("not_found"):
            refused()


def test_amounts_are_kept_as_entered(data) -> None:
    lines = [_line(amount=0.75, unit="oz"), _line("campari", 22.5, unit="ml"), _line("soda_water", 5, unit="top_up")]
    made = recipes.add_version(data, "negroni", _version(lines=lines), "u1")
    assert [(line["amount"], line["unit"]) for line in made["lines"]] == [(0.75, "oz"), (22.5, "ml"), (None, "top_up")]


def test_a_garnish_can_be_left_out_unless_it_says_otherwise(data) -> None:
    garnish = [_line("orange", 1, unit="slice"), _line("lemon", 1, unit="twist", optional=False)]
    made = recipes.add_version(data, "negroni", _version(garnish=garnish), "u1")
    assert [line["optional"] for line in made["garnish"]] == [True, False]
    assert made["lines"][0]["optional"] is False


@pytest.mark.parametrize(
    ("wrong", "key"),
    [
        ({"name": None}, "name_missing"),
        ({"lines": []}, "lines_missing"),
        ({"lines": [_line(amount=None)]}, "amount_missing"),
        ({"lines": [_line("unobtainium")]}, "not_found"),
        ({"garnish": [_line(item_id="gone")]}, "not_found"),
        ({"glass": None}, "glass_missing"),
        ({"glass": "other"}, "glass_missing"),
        ({"based_on": "daiquiri.classic"}, "not_found"),
    ],
)
def test_a_refused_version_leaves_no_trace(data, wrong, key) -> None:
    before = deepcopy(data)
    with _refused(key):
        recipes.add_version(data, "negroni", _version(**wrong), "u1")
    assert data == before


def test_a_glass_in_ones_own_words(data) -> None:
    made = recipes.add_version(data, "negroni", _version(glass="other", glass_text="Jam jar"), "u1")
    assert made["glass_text"] == "Jam jar"
    recipes.save_version(data, made["id"], {"glass": "coupe"})
    assert (made["glass"], made["glass_text"]) == ("coupe", None)


def test_versions_based_on_a_deleted_one_move_up(data) -> None:
    first = recipes.add_version(data, "negroni", _version(based_on=NEGRONI), "u1")
    second = recipes.add_version(data, "negroni", _version(based_on=first["id"]), "u1")
    recipes.delete_version(data, first["id"])
    assert second["based_on"] == NEGRONI


# --- Drinks ---


def test_a_drink_always_has_a_version(data) -> None:
    made = _drink(data, aliases=["M"], families=["sour"])
    (only,) = recipes.versions_of(data, made["id"])
    with _refused("last_version"):
        recipes.delete_version(data, only["id"])
    with _refused("lines_missing"):
        recipes.add_drink(data, {"name": "Empty"}, _version(lines=[]), "u1")
    with _refused("name_missing"):
        recipes.add_drink(data, {}, _version(), "u1")
    assert list(data["drinks"]) == [made["id"]]


def test_deleting_a_drink_takes_its_versions_along(data) -> None:
    made, other = _drink(data), _drink(data, "Other")
    riff = _drink(data, "Riff", riff_of=made["id"])
    recipes.delete_drink(data, made["id"])
    assert set(data["drinks"]) == {other["id"], riff["id"]}
    assert {v["drink_id"] for v in data["versions"].values()} == {other["id"], riff["id"]}
    assert riff["riff_of"] is None


def test_a_drink_is_no_riff_on_itself(data) -> None:
    first = _drink(data, riff_of="boulevardier")
    second = _drink(data, "Second", riff_of=first["id"])
    for riff_of in (first["id"], second["id"]):
        with _refused("riff_of_itself"):
            recipes.save_drink(data, first["id"], {"riff_of": riff_of})
    with _refused("not_found"):
        recipes.save_drink(data, first["id"], {"riff_of": "gone"})


@pytest.mark.parametrize("builtin", [True, False])
def test_the_house_version(data, builtin) -> None:
    drink_id = "negroni" if builtin else _drink(data)["id"]
    first = recipes.house_version(data, drink_id)
    mine = recipes.add_version(data, drink_id, _version(based_on=first["id"]), "u1")
    assert recipes.house_version(data, drink_id) is first
    recipes.set_house_version(data, mine["id"])
    assert recipes.house_version(data, drink_id) is mine
    recipes.delete_version(data, mine["id"])
    assert recipes.house_version(data, drink_id) is first
    assert data["drink_overrides"] == {}


def test_when_a_built_in_drink_is_served(data) -> None:
    built_in = catalog.DRINKS["irish_coffee"]["occasions"]
    assert built_in == ["after_dinner", "winter"] == recipes.occasions_of(data, "irish_coffee")
    # Kept in the order of the list, beside what else was changed.
    recipes.hide_drink(data, "irish_coffee", True)
    recipes.set_occasions(data, "irish_coffee", ["winter", "brunch"])
    assert data["drink_overrides"]["irish_coffee"] == {"id": "irish_coffee", "hidden": True, "occasions": ["brunch", "winter"]}
    assert recipes.occasions_of(data, "irish_coffee") == ["brunch", "winter"]
    # For nothing at all is an answer too, and another change leaves it be.
    recipes.set_occasions(data, "irish_coffee", [])
    recipes.hide_drink(data, "irish_coffee", False)
    assert data["drink_overrides"] == {"irish_coffee": {"id": "irish_coffee", "occasions": []}}
    assert recipes.occasions_of(data, "irish_coffee") == []
    # Back as it was: nothing is kept, and what is built in was never touched.
    recipes.set_occasions(data, "irish_coffee", ["winter", "after_dinner"])
    assert data["drink_overrides"] == {}
    assert catalog.DRINKS["irish_coffee"]["occasions"] is built_in and built_in == ["after_dinner", "winter"]
    # The user's own say it themselves.
    own = _drink(data)["id"]
    assert recipes.occasions_of(data, own) == []
    with _refused("not_found"):
        recipes.set_occasions(data, own, ["winter"])


def test_where_a_built_in_drink_is_from(data) -> None:
    recipes.set_origins(data, "negroni", ["IT", "FR"])
    assert data["drink_overrides"] == {"negroni": {"id": "negroni", "origins": ["FR", "IT"]}}
    # From nowhere in particular is an answer too, and another change leaves it be.
    recipes.set_origins(data, "negroni", [])
    recipes.set_occasions(data, "negroni", ["winter"])
    recipes.set_occasions(data, "negroni", ["before_dinner"])
    assert data["drink_overrides"] == {"negroni": {"id": "negroni", "origins": []}}
    recipes.set_origins(data, "negroni", ["IT"])
    recipes.set_origins(data, "pisco_sour", ["PE", "CL"])  # the order says nothing
    assert data["drink_overrides"] == {}
    with _refused("not_found"):
        recipes.set_origins(data, _drink(data)["id"], ["SE"])


def test_hiding_a_built_in_drink(data) -> None:
    mine = recipes.add_version(data, "negroni", _version(), "u1")
    recipes.set_house_version(data, mine["id"])
    recipes.hide_drink(data, "negroni", True)
    assert data["drink_overrides"] == {
        "negroni": {"id": "negroni", "house_version_id": mine["id"], "hidden": True}
    }
    recipes.hide_drink(data, "negroni", False)
    recipes.set_house_version(data, NEGRONI)
    assert data["drink_overrides"] == {}
    with _refused("not_found"):
        recipes.hide_drink(data, _drink(data)["id"], True)


# --- Together with the bar ---


@pytest.mark.parametrize("part", ["lines", "garnish"])
def test_an_ingredient_in_a_recipe_cannot_be_deleted(data, part) -> None:
    own = bars.save_ingredient(data, {"name": "Shrub", "kind": "syrup"}, None, "u1")
    made = recipes.add_version(data, "negroni", _version(**{part: [_line(own["id"])]}), "u1")
    with _refused("ingredient_in_use"):
        bars.delete_ingredient(data, own["id"])
    recipes.delete_version(data, made["id"])
    bars.delete_ingredient(data, own["id"])


def test_a_recipe_follows_the_bottle_it_names(data) -> None:
    home = next(iter(data["bars"]))
    cart = bars.save_bar(data, {"name": "Cart"}, None, "u1")["id"]
    here, there = (bars.add_item(data, {"bar_id": b, "ingredient_id": "gin"}, "u1") for b in (home, cart))
    made = recipes.add_version(data, "negroni", _version(lines=[_line(item_id=here["id"])]), "u1")
    bars.move_item(data, here["id"], cart, None, "u1")  # becomes one with the bottle there
    assert made["lines"][0]["item_id"] == there["id"]
    bars.delete_item(data, there["id"])
    assert made["lines"][0]["item_id"] is None


def test_the_glass_of_a_style_and_of_one_item(data) -> None:
    bars.set_glass(data, "stout", "mug")
    assert data["ingredient_overrides"] == {"stout": {"id": "stout", "glass": "mug"}}
    bars.set_glass(data, "stout", None)
    assert data["ingredient_overrides"] == {}
    own = bars.save_ingredient(data, {"name": "Smoked beer", "parent_id": "beer"}, None, "u1")
    bars.set_glass(data, own["id"], "mug")
    assert own["glass"] == "mug"
    with _refused("not_found"):
        bars.set_glass(data, "gone", "mug")

    item = bars.add_item(data, {"ingredient_id": "stout"}, "u1")
    assert item["glass"] is None
    with _refused("glass_missing"):
        bars.save_item(data, {"glass": "other"}, item["id"], "u1")
    bars.save_item(data, {"glass": "other", "glass_text": "The brewery's own"}, item["id"], "u1")
    bars.save_item(data, {"glass": None}, item["id"], "u1")
    assert item["glass_text"] is None
