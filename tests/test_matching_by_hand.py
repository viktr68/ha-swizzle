"""A made-up home checked by hand (SPEC §13, Phase 3): two bars in use that share some things, and one
put away. What each drink should say was worked out by reading the recipes, before running the code.
"""

from __future__ import annotations

from typing import Any

import pytest

from custom_components.swizzle import bars, matching
from custom_components.swizzle.storage import empty_data

CABINET, CELLAR, PATIO, SHARED = "Cabinet", "Cellar", "Patio", None

# Where, what, and what is special about it.
HOME: list[tuple[str | None, str, dict[str, Any]]] = [
    (CABINET, "london_dry_gin", {"label": "Tanqueray"}),
    (CABINET, "bourbon", {}),
    (CABINET, "cognac", {}),
    (CABINET, "blanco_tequila", {"status": "low"}),
    (CABINET, "vodka", {"status": "out"}),
    (CABINET, "campari", {}),
    (CABINET, "triple_sec", {"label": "Cointreau"}),
    (CABINET, "coffee_liqueur", {}),
    (CABINET, "sweet_vermouth", {}),
    (CABINET, "dry_vermouth", {"status": "out", "spares": 1}),
    (CABINET, "aromatic_bitters", {}),
    (CABINET, "orange_bitters", {}),
    (CABINET, "tonic_water", {"count": 4}),
    (CABINET, "soda_water", {}),
    (CABINET, "cocktail_cherry", {}),
    (CABINET, "chardonnay", {}),
    (CELLAR, "white_rum", {}),
    (CELLAR, "aged_rum", {}),
    (CELLAR, "dark_rum", {"status": "out"}),
    (CELLAR, "rye_whiskey", {}),
    (CELLAR, "irish_whiskey", {}),
    (CELLAR, "citrus_vodka", {}),
    (CELLAR, "aperol", {}),
    (CELLAR, "prosecco", {}),
    (CELLAR, "ipa", {"count": 6}),
    (CELLAR, "ginger_beer", {"count": 3}),
    (CELLAR, "cola", {}),
    (SHARED, "lime", {}),
    (SHARED, "lemon", {"status": "out"}),
    (SHARED, "egg", {}),
    (SHARED, "mint", {}),
    (SHARED, "cream", {}),
    (SHARED, "coffee", {}),
    (SHARED, "honey", {}),
    (PATIO, "pisco", {}),
    (PATIO, "green_chartreuse", {}),
]

READY = "ready"


def fetch(*what: str) -> tuple[str, ...]:
    return ("fetch", *what)


def short(*what: str) -> tuple[str, ...]:
    return ("short", *what)


# The drink, at the cabinet, in the cellar.
BY_HAND: dict[str, tuple[Any, Any]] = {
    "negroni": (READY, fetch("gin", "campari", "sweet_vermouth")),
    "americano": (READY, fetch("campari", "sweet_vermouth", "soda_water")),
    "old_fashioned": (READY, fetch("bourbon", "aromatic_bitters")),
    "dry_martini": (READY, fetch("gin", "dry_vermouth")),
    "manhattan": (fetch("rye_whiskey"), fetch("sweet_vermouth", "aromatic_bitters")),
    "boulevardier": (READY, fetch("bourbon", "campari", "sweet_vermouth")),
    "daiquiri": (fetch("white_rum"), READY),
    "margarita": (READY, fetch("tequila", "triple_sec")),
    "gin_and_tonic": (READY, fetch("gin", "tonic_water")),
    "moscow_mule": (fetch("vodka", "ginger_beer"), READY),
    "cuba_libre": (fetch("white_rum", "cola"), READY),
    "mojito": (fetch("white_rum"), fetch("soda_water")),
    "aperol_spritz": (fetch("aperol", "prosecco"), fetch("soda_water")),
    "irish_coffee": (fetch("irish_whiskey"), READY),
    "white_russian": (fetch("vodka"), fetch("coffee_liqueur")),
    "whiskey_sour": (short("lemon"), short("lemon")),
    "french_75": (short("lemon"), short("lemon")),
    "dark_n_stormy": (short("dark_rum"), short("dark_rum")),
    "espresso_martini": (short("espresso"), short("espresso")),
    "cosmopolitan": (short("cranberry_juice"), short("cranberry_juice")),
    "last_word": (short("green_chartreuse", "maraschino_liqueur"),) * 2,
    "pisco_sour": (short("pisco", "lemon"),) * 2,
    "penicillin": (short("blended_scotch", "lemon", "ginger", "islay_scotch"),) * 2,
}


@pytest.fixture(scope="module")
def home(checked_recipes) -> dict[str, Any]:
    data = empty_data()
    ids = {name: bars.save_bar(data, {"name": name}, None, None)["id"] for name in (CABINET, CELLAR, PATIO)}
    data["settings"]["locations"] = []
    for place, ingredient_id, more in HOME:
        bars.add_item(data, {"bar_id": place and ids[place], "ingredient_id": ingredient_id, **more}, None)
    bars.put_away(data, ids[PATIO], True)
    return {"data": data, "ids": ids, "found": matching.matches(data)}


@pytest.mark.parametrize("drink_id", BY_HAND)
def test_drink(home, drink_id: str) -> None:
    for place, expected in zip((CABINET, CELLAR), BY_HAND[drink_id], strict=True):
        at_bar = home["found"]["bars"][home["ids"][place]]
        one = at_bar["versions"][at_bar["drinks"][drink_id]]
        said = {
            "ready": lambda one=one: READY,
            "fetch": lambda one=one: fetch(*(f["ingredient_id"] for f in one["fetch"])),
            "short": lambda one=one: short(*one["buy"]),
        }[one["state"]]()
        assert said == expected, place


def test_how_many_can_be_made(home) -> None:
    ready = {drink_id for drink_id, one in home["found"]["drinks"].items() if one["state"] == READY}
    assert ready == {
        # at the cabinet
        "negroni", "americano", "old_fashioned", "dry_martini", "boulevardier", "margarita", "gin_and_tonic",
        "mint_julep", "virgin_mojito",
        # in the cellar
        "daiquiri", "moscow_mule", "cuba_libre", "irish_coffee",
    }


def test_buy_next(home) -> None:
    found = {one["ingredient_id"]: one for one in home["found"]["buy_next"]}
    assert home["found"]["buy_next"][0]["ingredient_id"] == "lemon"
    assert {one: sorted(v.split(".")[0] for v in found[one]["versions"]) for one in found} == {
        "lemon": ["french_75", "gin_fizz", "sidecar", "tom_collins", "whiskey_sour"],
        "dark_rum": ["dark_n_stormy"],
        "espresso": ["espresso_martini"],
        "cranberry_juice": ["cosmopolitan"],
        "cachaca": ["caipirinha"],
        "demerara_sugar": ["queens_park_swizzle"],
        "grapefruit_soda": ["paloma"],
        "peach": ["bellini"],
    }


def test_served_as_it_is(home) -> None:
    def served(place: str) -> dict[str, set[tuple[str, str]]]:
        items, out = home["data"]["items"], {}
        for one in home["found"]["bars"][home["ids"][place]]["served"]:
            what = items[one["item_id"]]["ingredient_id"] if one["item_id"] else "tap water"
            out.setdefault(one["group"], set()).add((what, one["state"]))
        return out

    assert served(CABINET) == {
        "beer": {("ipa", "fetch")},
        "wine": {("chardonnay", READY), ("sweet_vermouth", READY), ("dry_vermouth", READY), ("prosecco", "fetch")},
        "soft": {
            ("tonic_water", READY), ("soda_water", READY), ("tap water", READY),
            ("ginger_beer", "fetch"), ("cola", "fetch"),
        },
    }
    assert served(CELLAR)["beer"] == {("ipa", READY)}


def test_what_is_out(home) -> None:
    items = home["data"]["items"]
    out = {
        items[one["item_id"]]["ingredient_id"]: [items[e["item_id"]]["ingredient_id"] for e in one["elsewhere"]]
        for one in home["found"]["out"]
    }
    # The dry vermouth has a spare. A citrus vodka in the cellar is vodka too.
    assert out == {"vodka": ["citrus_vodka"], "dark_rum": [], "lemon": []}
