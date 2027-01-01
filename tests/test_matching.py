"""What counts as having an ingredient (SPEC §5): each test is named after the rule it checks."""

from __future__ import annotations

from datetime import date
import random
from typing import Any

import pytest

from custom_components.swizzle import bars, catalog, matching, recipes, wants
from custom_components.swizzle.storage import empty_data

pytestmark = pytest.mark.usefixtures("checked_recipes")

HERE, OTHER, AWAY = "here", "other", "away"


@pytest.fixture
def data() -> dict[str, Any]:
    data = empty_data()
    data["settings"]["locations"] = []
    for name in (HERE, OTHER, AWAY):
        bars.save_bar(data, {"name": name}, None, None)
    ids = {bar["name"]: key for key, bar in data["bars"].items()}
    data["bars"] = {name: {**data["bars"][key], "id": name} for name, key in ids.items()}
    bars.put_away(data, AWAY, True)
    return data


def _add(data, *what: str, bar: str | None = HERE, **more: Any) -> dict[str, Any]:
    for one in what:
        item = bars.add_item(data, {"bar_id": bar, "ingredient_id": one, **more}, None)
    return item


def _own(data, name: str, parent: str | None = None, **more: Any) -> str:
    values = {"name": name, "parent_id": parent, "kind": None if parent else "other"}
    one = bars.save_ingredient(data, values, None, None)
    one.update(more)
    return one["id"]


def _drink(data, *lines: str | dict[str, Any], name: str = "Test", **version: Any) -> str:
    """A drink of one version, built in the glass without ice. Gives the version's id."""
    lines = [{"ingredient_id": one} if isinstance(one, str) else one for one in lines]
    first = {
        "name": "One", "glass": "rocks", "method": "build",
        "lines": [{"amount": 30, **one} for one in lines], **version,
    }
    drink = recipes.add_drink(data, {"name": name}, first, None)
    return recipes.house_version(data, drink["id"])["id"]


def _at(data, version_id: str, bar: str = HERE) -> dict[str, Any]:
    return matching.matches(data)["bars"][bar]["versions"][version_id]


def _state(data, version_id: str, bar: str = HERE) -> str:
    return _at(data, version_id, bar)["state"]


def _next(data) -> dict[str, dict[str, Any]]:
    return {one["ingredient_id"]: one for one in matching.matches(data)["buy_next"]}


# --- 1. The bottle it names -------------------------------------------------


def test_a_named_bottle_on_hand_meets_the_line(data) -> None:
    bottle = _add(data, "london_dry_gin", label="Good gin")
    version = _drink(data, {"ingredient_id": "gin", "item_id": bottle["id"]})
    assert _at(data, version)["lines"] == [None]


def test_a_named_bottle_that_is_out_gives_way_to_another_and_says_so(data) -> None:
    bottle = _add(data, "gin", label="Good gin")
    other = _add(data, "gin", label="Other gin")
    version = _drink(data, {"ingredient_id": "gin", "item_id": bottle["id"]})
    bars.set_status(data, bottle["id"], "out", date(2026, 1, 1))
    found = _at(data, version)
    assert (found["state"], found["lines"]) == ("ready", [{"how": "other_bottle", "item_id": other["id"]}])


def test_a_named_bottle_at_another_bar_is_the_one_to_fetch(data) -> None:
    _add(data, "gin", bar=OTHER)
    bottle = _add(data, "gin", bar=OTHER, label="Good gin")
    version = _drink(data, {"ingredient_id": "gin", "item_id": bottle["id"]})
    assert [one["item_id"] for one in _at(data, version)["fetch"]] == [bottle["id"]]


def test_another_bottle_here_goes_before_the_named_one_at_another_bar(data) -> None:
    bottle = _add(data, "gin", bar=OTHER, label="Good gin")
    _add(data, "gin")
    assert _state(data, _drink(data, {"ingredient_id": "gin", "item_id": bottle["id"]})) == "ready"


# --- 2. The tree ------------------------------------------------------------


def test_the_general_is_met_by_the_specific(data) -> None:
    _add(data, "london_dry_gin")
    assert _state(data, _drink(data, "gin")) == "ready"


def test_the_specific_is_not_met_by_the_general_or_a_neighbour(data) -> None:
    version = _drink(data, "london_dry_gin")
    _add(data, "gin", "old_tom_gin")
    assert _at(data, version)["buy"] == ["london_dry_gin"]


def test_the_tree_goes_all_the_way_down_also_through_the_users_own(data) -> None:
    _add(data, _own(data, "My island", "islay_scotch"))
    assert [_state(data, _drink(data, one)) for one in ("whiskey", "scotch", "islay_scotch", "bourbon")] == [
        "ready", "ready", "ready", "short",
    ]


def test_a_flavoured_spirit_only_counts_when_it_is_asked_for(data) -> None:
    _add(data, "citrus_vodka", _own(data, "Lemon peel vodka", "citrus_vodka"), "spiced_rum")
    assert _state(data, _drink(data, "citrus_vodka")) == "ready"
    assert _at(data, _drink(data, "vodka", name="Plain"))["buy"] == ["vodka"]
    assert _at(data, _drink(data, "rum", name="Rum"))["buy"] == ["rum"]


def test_a_flavoured_spirit_at_another_bar_is_not_what_to_fetch(data) -> None:
    _add(data, "vanilla_vodka", bar=OTHER)
    assert _at(data, _drink(data, "vodka"))["buy"] == ["vodka"]


def test_a_flavoured_bottle_the_recipe_names_still_counts(data) -> None:
    bottle = _add(data, "citrus_vodka")
    assert _state(data, _drink(data, {"ingredient_id": "vodka", "item_id": bottle["id"]})) == "ready"


def test_low_counts_and_out_does_not(data) -> None:
    item = _add(data, "gin", status="low")
    version = _drink(data, "gin")
    assert _state(data, version) == "ready"
    item["status"] = "out"
    assert _state(data, version) == "short"


def test_a_spare_counts_when_the_open_bottle_is_out(data) -> None:
    _add(data, "gin", status="out", spares=1)
    assert _state(data, _drink(data, "gin")) == "ready"
    assert matching.matches(data)["out"] == []


def test_what_is_served_as_it_is_still_goes_into_a_drink(data) -> None:
    assert _add(data, "prosecco")["serve"] is True
    assert _state(data, _drink(data, "sparkling_wine")) == "ready"


# --- 3. Made from something you have ----------------------------------------


def test_lemons_are_lemon_juice(data) -> None:
    _add(data, "lemon")
    version = _drink(data, "lemon_juice")
    assert _at(data, version) == {
        "state": "ready", "buy": [], "fetch": [], "swaps": [], "past": [], "garnish": [],
        "lines": [{"how": "made", "made": "lemon_juice"}],
    }


def test_the_bottled_goes_before_making_it(data) -> None:
    _add(data, "lemon", "lemon_juice")
    assert _at(data, _drink(data, "lemon_juice"))["lines"] == [None]


def test_juice_is_not_a_lemon(data) -> None:
    _add(data, "lemon_juice")
    assert _at(data, _drink(data, "lemon"))["buy"] == ["lemon"]


def test_everything_it_is_made_from_has_to_be_there(data) -> None:
    both = _own(data, "Oleo", **{"from": ["lemon", "honey"]})
    version = _drink(data, both)
    _add(data, "lemon")
    assert _at(data, version)["buy"] == ["honey"]
    _add(data, "honey")
    assert _state(data, version) == "ready"


def test_with_two_parts_missing_the_thing_itself_is_what_to_buy(data) -> None:
    both = _own(data, "Oleo", **{"from": ["lemon", "honey"]})
    assert _at(data, _drink(data, both))["buy"] == [both]


def test_syrup_is_made_from_staples(data) -> None:
    assert _at(data, _drink(data, "simple_syrup"))["lines"] == [{"how": "made", "made": "simple_syrup"}]


def test_what_is_made_counts_for_what_it_is_a_kind_of(data) -> None:
    syrup = _own(data, "Syrup")
    _own(data, "Honey syrup", syrup, **{"from": ["honey"]})
    _add(data, "honey")
    assert _state(data, _drink(data, syrup)) == "ready"


def test_made_from_something_made(data) -> None:
    sour_mix = _own(data, "Sour mix", **{"from": ["lemon_juice", "simple_syrup"]})
    version = _drink(data, sour_mix)
    assert _at(data, version)["buy"] == ["lemon"]
    _add(data, "lemon")
    assert _state(data, version) == "ready"


def test_made_from_each_other_ends(data) -> None:
    one = _own(data, "One")
    two = _own(data, "Two", **{"from": [one]})
    data["ingredients"][one]["from"] = [two]
    assert _state(data, _drink(data, one)) == "short"


# --- 4. Staples -------------------------------------------------------------


def test_a_staple_is_assumed(data) -> None:
    assert _state(data, _drink(data, "sugar", "salt", "water", "ice")) == "ready"


def test_a_staple_is_simply_there_and_not_made_from_itself(data) -> None:
    # A sugar cube, which is a kind of sugar, can be a spoon of sugar; sugar itself is just sugar.
    found = _at(data, _drink(data, "sugar", "sugar_cube"))
    assert found["lines"] == [None, {"how": "made", "made": "sugar_cube"}]


def test_a_kind_of_staple_is_not_assumed(data) -> None:
    assert _at(data, _drink(data, "demerara_sugar"))["buy"] == ["demerara_sugar"]


def test_a_staple_marked_out_for_all_bars_is_short(data) -> None:
    _add(data, "sugar", bar=None, status="out")
    assert _at(data, _drink(data, "simple_syrup"))["buy"] == ["sugar"]


def test_a_staple_marked_out_at_one_bar_is_fetched_from_another(data) -> None:
    _add(data, "ice", status="out")
    version = _drink(data, "gin", ice="cubes")
    _add(data, "gin", bar=None)
    found = _at(data, version)
    assert found["fetch"] == [{"ingredient_id": "ice", "item_id": None, "bar_id": OTHER}]
    assert (found["state"], _state(data, version, OTHER)) == ("fetch", "ready")


def test_another_of_it_here_goes_before_the_mark(data) -> None:
    _add(data, "sugar", status="out")
    _add(data, "sugar", bar=None)
    assert _state(data, _drink(data, "sugar")) == "ready"


@pytest.mark.parametrize(
    ("version", "needs"),
    [
        ({"method": "build", "ice": "cubes"}, True),
        ({"method": "shake", "ice": "none"}, True),
        ({"method": "stir", "ice": "none"}, True),
        ({"method": "build", "ice": "none"}, False),
        ({"method": "muddle", "ice": "none"}, False),
    ],
)
def test_ice_is_needed_where_the_recipe_uses_it(data, version, needs: bool) -> None:
    _add(data, "ice", bar=None, status="out")
    assert _at(data, _drink(data, "water", **version))["buy"] == (["ice"] if needs else [])


# --- Optional lines and garnish ---------------------------------------------


def test_an_optional_line_never_stops_a_drink_but_says_it_is_missing(data) -> None:
    _add(data, "gin")
    found = _at(data, _drink(data, "gin", {"ingredient_id": "egg_white", "optional": True}))
    assert (found["state"], found["lines"][1]) == ("ready", {"how": "missing", "buy": "egg"})


def test_an_optional_line_at_another_bar_is_not_a_reason_to_fetch(data) -> None:
    _add(data, "gin")
    _add(data, "egg", bar=OTHER)
    found = _at(data, _drink(data, "gin", {"ingredient_id": "egg_white", "optional": True}))
    assert (found["state"], found["lines"][1]["how"]) == ("ready", "fetch")


def test_a_garnish_only_counts_when_it_is_required(data) -> None:
    _add(data, "gin")
    twist = {"ingredient_id": "lemon", "amount": 1, "unit": "twist"}
    assert _state(data, _drink(data, "gin", garnish=[twist])) == "ready"
    assert _at(data, _drink(data, "gin", garnish=[{**twist, "optional": False}]))["buy"] == ["lemon"]


# --- Short by N -------------------------------------------------------------


def test_short_by_counts_purchases_not_lines(data) -> None:
    twist = {"ingredient_id": "lemon", "amount": 1, "unit": "twist", "optional": False}
    assert _at(data, _drink(data, "lemon_juice", garnish=[twist]))["buy"] == ["lemon"]
    assert _at(data, _drink(data, "scotch", "islay_scotch"))["buy"] == ["islay_scotch"]
    assert _at(data, _drink(data, "gin", "campari"))["buy"] == ["gin", "campari"]


def test_a_drink_is_as_ready_as_its_most_ready_version(data) -> None:
    found = lambda: matching.matches(data)  # noqa: E731
    _add(data, "rye_whiskey", "dry_vermouth", "aromatic_bitters")
    # Classic lacks the sweet vermouth, and so does the perfect one: a tie, so the house version.
    assert found()["bars"][HERE]["drinks"]["manhattan"] == "manhattan.classic"
    recipes.set_house_version(data, "manhattan.perfect")
    assert found()["bars"][HERE]["drinks"]["manhattan"] == "manhattan.perfect"
    # Now one is ready and the house version isn't.
    recipes.set_house_version(data, "sazerac.rye")
    _add(data, "cognac", "peychauds_bitters", "absinthe")
    bars.set_status(data, next(iter(data["items"])), "out", date(2026, 1, 1))
    assert found()["bars"][HERE]["drinks"]["sazerac"] == "sazerac.classic"


# --- At another bar ---------------------------------------------------------


def test_another_bar_makes_it_ready_if_you_fetch(data) -> None:
    _add(data, "gin")
    campari = _add(data, "campari", bar=OTHER)
    found = _at(data, _drink(data, "gin", "campari"))
    what = {"ingredient_id": "campari", "item_id": campari["id"], "bar_id": OTHER}
    assert (found["state"], found["fetch"], found["buy"]) == ("fetch", [what], [])


def test_shared_is_at_every_bar_in_use(data) -> None:
    _add(data, "gin", bar=None)
    version = _drink(data, "gin")
    assert _state(data, version, HERE) == _state(data, version, OTHER) == "ready"


def test_what_stands_at_another_bar_is_never_short(data) -> None:
    _add(data, "gin", bar=OTHER)
    found = _at(data, _drink(data, "gin", "campari"))
    assert (found["state"], found["buy"], len(found["fetch"])) == ("short", ["campari"], 1)


def test_the_lemons_at_another_bar_are_lemon_juice_to_fetch(data) -> None:
    lemons = _add(data, "lemon", bar=OTHER)
    line = _at(data, _drink(data, "lemon_juice"))["lines"][0]
    assert (line["how"], line["made"], line["fetch"][0]["item_id"]) == ("fetch", "lemon_juice", lemons["id"])


def test_one_thing_is_fetched_once(data) -> None:
    _add(data, "lemon", bar=OTHER)
    assert len(_at(data, _drink(data, "lemon_juice", "lemon"))["fetch"]) == 1


def test_a_bar_put_away_counts_nowhere_until_it_is_back(data) -> None:
    _add(data, "gin", bar=AWAY)
    version = _drink(data, "gin")
    assert _state(data, version) == "short"
    assert AWAY not in matching.matches(data)["bars"]
    bars.put_away(data, AWAY, False)
    assert (_state(data, version), _state(data, version, AWAY)) == ("fetch", "ready")


# --- Buy next ---------------------------------------------------------------


def test_buy_next_counts_the_versions_that_one_purchase_opens(data) -> None:
    _add(data, "gin", "dry_vermouth", "sweet_vermouth")
    found = _next(data)
    assert found["campari"]["versions"] == ["negroni.classic"]
    assert found["orange_bitters"]["versions"] == ["dry_martini.fifty_fifty"]


def test_buy_next_is_never_what_another_bar_has(data) -> None:
    _add(data, "gin", "sweet_vermouth")
    _add(data, "campari", bar=OTHER)
    assert "campari" not in _next(data)


def test_buy_next_counts_a_drink_that_then_needs_a_fetch(data) -> None:
    _add(data, "gin")
    _add(data, "sweet_vermouth", bar=OTHER)
    assert "negroni.classic" in _next(data)["campari"]["versions"]


def test_buy_next_says_when_a_bar_put_away_has_it(data) -> None:
    _add(data, "gin", "sweet_vermouth")
    item = _add(data, "campari", bar=AWAY)
    assert _next(data)["campari"]["away"] == [{"item_id": item["id"], "bar_id": AWAY}]


def test_buy_next_the_specific_also_opens_what_asks_for_the_general(data) -> None:
    general, specific = _drink(data, "gin"), _drink(data, "old_tom_gin")
    found = _next(data)
    assert found["gin"]["versions"] == [general]
    assert set(found["old_tom_gin"]["versions"]) == {general, specific}


def test_buy_next_most_first_and_the_want_to_make_list_before_that(data) -> None:
    # Lemons: a Tom Collins, a Gin Fizz and a Sidecar. Campari: a Negroni and an Americano.
    _add(data, "gin", "sweet_vermouth", "soda_water", "cognac", "triple_sec")
    assert matching.matches(data)["buy_next"][0]["ingredient_id"] == "lemon"
    want = wants.add(data, {"drink_id": "negroni"}, None)
    first = matching.matches(data)["buy_next"][0]
    assert (first["ingredient_id"], first["wanted"]) == ("campari", ["negroni"])
    wants.tick(data, want["id"], True, date(2026, 1, 1))
    assert matching.matches(data)["buy_next"][0]["ingredient_id"] == "lemon"


def test_a_hidden_drink_is_no_reason_to_buy(data) -> None:
    _add(data, "gin", "sweet_vermouth")
    recipes.hide_drink(data, "negroni", True)
    assert "campari" not in _next(data)
    assert matching.matches(data)["drinks"]["negroni"]["hidden"] is True


# --- Served as it is ----------------------------------------------------------


def _served(data, bar: str = HERE) -> list[tuple[str, str | None, str]]:
    return [(one["group"], one["item_id"], one["state"]) for one in matching.matches(data)["bars"][bar]["served"]]


TAP = ("soft", None, "ready")


def test_tap_water_is_always_there_unless_marked_out(data) -> None:
    assert _served(data) == [TAP]
    _add(data, "water", status="out")
    assert (_served(data), _served(data, OTHER)) == ([], [TAP])


def test_served_in_groups_and_never_short(data) -> None:
    ids = {one: _add(data, one)["id"] for one in ("ipa", "port", "cola", "gin", "lager")}
    whisky = _add(data, "single_malt_scotch", serve=True)["id"]
    data["items"][ids["lager"]]["status"] = "out"
    assert set(_served(data)) == {
        ("beer", ids["ipa"], "ready"), ("wine", ids["port"], "ready"), ("soft", ids["cola"], "ready"),
        ("other", whisky, "ready"), TAP,
    }


def test_served_at_another_bar_is_to_fetch_unless_the_same_is_here(data) -> None:
    there = _add(data, "ipa", bar=OTHER, label="Hoppy")
    _add(data, "ipa", bar=AWAY, label="Winter")
    assert _served(data) == [("beer", there["id"], "fetch"), TAP]
    here = _add(data, "ipa", label="hoppy ")
    assert _served(data) == [("beer", here["id"], "ready"), TAP]


# --- What is out --------------------------------------------------------------


def test_out_says_which_other_bar_has_it(data) -> None:
    gone = _add(data, "gin", status="out")
    there = _add(data, "old_tom_gin", bar=OTHER)
    _add(data, "cola", bar=AWAY, status="out")
    assert matching.matches(data)["out"] == [
        {"item_id": gone["id"], "elsewhere": [{"item_id": there["id"], "bar_id": OTHER}]}
    ]


# --- Kept out of drinks (SPEC §4a) --------------------------------------------


def test_a_bottle_kept_out_of_drinks_counts_for_no_recipe(data) -> None:
    drink = _drink(data, "whiskey")
    best = _add(data, "bourbon", label="Sunday best", unmixed=True)
    assert (_at(data, drink)["state"], _at(data, drink)["buy"]) == ("short", ["whiskey"])
    assert "whiskey" in _next(data)
    # It is still there, to be served as it is, which the switch turned on.
    assert best["serve"]
    assert best["id"] in [one["item_id"] for one in matching.matches(data)["bars"][HERE]["served"]]
    _add(data, "rye_whiskey")
    assert _state(data, drink) == "ready"


def test_nor_at_another_bar_nor_when_a_recipe_names_it(data) -> None:
    best = _add(data, "bourbon", label="Sunday best", bar=OTHER, unmixed=True)
    named = _drink(data, {"ingredient_id": "bourbon", "item_id": best["id"]})
    assert _state(data, named) == "short" and _state(data, named, OTHER) == "short"
    plain = _add(data, "bourbon")
    assert _at(data, named)["lines"] == [{"how": "other_bottle", "item_id": plain["id"]}]


def test_nor_for_what_is_made_or_stands_in_or_is_put_away(data) -> None:
    lemonade = _drink(data, "lemon_juice")
    _add(data, "lemon", unmixed=True)
    _add(data, "gin", bar=AWAY, unmixed=True)
    gin = _drink(data, "gin")
    rye = _drink(data, "rye_whiskey")
    data["ingredient_overrides"]["rye_whiskey"] = {"id": "rye_whiskey", "substitutes": ["bourbon"]}
    _add(data, "bourbon", unmixed=True)
    assert {_state(data, one) for one in (lemonade, gin, rye)} == {"short"}
    assert _next(data)["gin"]["away"] == []


def test_a_bottle_of_water_kept_out_and_gone_leaves_the_tap(data) -> None:
    drink = _drink(data, "water")
    _add(data, "water", label="From the glacier", unmixed=True, status="out")
    assert _state(data, drink) == "ready"


def test_the_switches_for_drinks_and_for_serving_go_together(data) -> None:
    item = _add(data, "bourbon")
    assert (item["serve"], item["unmixed"], bars.ways(data, item)) == (False, False, ["neat", "water", "rocks"])
    bars.save_item(data, {"unmixed": True, "ways": ["neat"]}, item["id"], None)
    assert (item["serve"], item["unmixed"], bars.ways(data, item)) == (True, True, ["neat"])
    bars.save_item(data, {"ways": []}, item["id"], None)
    assert item["unmixed"] and bars.ways(data, item) == []
    bars.save_item(data, {"serve": False}, item["id"], None)
    assert (item["serve"], item["unmixed"]) == (False, False)


def test_a_bottle_kept_out_stays_so_when_it_is_moved(data) -> None:
    best = _add(data, "bourbon", label="Sunday best", spares=2, unmixed=True, ways=["neat"])
    there = bars.move_item(data, best["id"], OTHER, 1, None)
    assert (there["unmixed"], there["serve"], there["ways"]) == (True, True, ["neat"])
    other = _add(data, "gin", label="Good")
    bars.move_item(data, _add(data, "gin", label="Good", bar=OTHER, unmixed=True, ways=["rocks"])["id"], HERE, None, None)
    assert (other["unmixed"], other["serve"], other["ways"]) == (True, True, ["rocks"])


# --- The same answers, worked out another way ---------------------------------


def _counts_as(everything: dict[str, Any], one: str | None) -> set[str]:
    if one is None:
        return set()
    record = everything[one]
    return {one} if record.get("flavoured") else {one} | _counts_as(everything, record.get("parent_id"))


def _simply(data, bar_ids: list[str]) -> set[str]:
    """Every ingredient there is at these bars together, by going round until nothing is added."""
    everything = {**catalog.INGREDIENTS, **data["ingredients"]}
    places = {None, *bar_ids}
    items = [i for i in data["items"].values() if i["bar_id"] in places and not i["unmixed"]]
    have = {up for i in items if i["status"] != "out" or i["spares"] for up in _counts_as(everything, i["ingredient_id"])}
    for bar_id in bar_ids:
        out = {i["ingredient_id"] for i in items if i["bar_id"] in (bar_id, None) and i["status"] == "out" and not i["spares"]}
        have |= {one for one, r in everything.items() if r.get("staple") and one not in out}
    while more := {
        up
        for one, r in everything.items()
        if r.get("from") and set(r["from"]) <= have
        for up in _counts_as(everything, one)
    } - have:
        have |= more
    return have


@pytest.mark.parametrize("seed", range(40))
def test_random_bars_agree_with_a_simpler_way(data, seed: int) -> None:
    rnd = random.Random(seed)
    asked = [line["ingredient_id"] for v in catalog.VERSIONS.values() for line in v["lines"]]
    pool = [*asked, "london_dry_gin", *["citrus_vodka", "vanilla_vodka", "spiced_rum"] * 3, "lemon", "lime", "egg", "honey", "ice", "sugar", "water", "demerara_sugar"]
    for one in rnd.choices(pool, k=rnd.randint(5, 45)):
        status, spares = rnd.choice(["have", "have", "low", "out"]), rnd.choice([0, 0, 0, 1])
        _add(data, one, bar=rnd.choice([HERE, HERE, OTHER, AWAY, None]), status=status, spares=spares, unmixed=rnd.random() < 0.1)
    found = matching.matches(data)
    stock = matching.Stock(data)
    anywhere = _simply(data, [HERE, OTHER])
    for bar in (HERE, OTHER):
        here = _simply(data, [bar])
        for version_id, version in catalog.VERSIONS.items():
            needed = {line["ingredient_id"] for line in version["lines"] if not line["optional"]}
            if matching.uses_ice(version):
                needed.add("ice")
            expected = "ready" if needed <= here else "fetch" if needed <= anywhere else "short"
            one = found["bars"][bar]["versions"][version_id]
            assert one["state"] == expected, (version_id, bar)
            # What it says to buy is enough, and none of it can be left out.
            if expected == "short":
                for left_out in (None, *one["buy"]):
                    bought = frozenset(one["buy"]) - {left_out}
                    met = all(stock.find(line, bar, bought=bought) for line in needed)
                    assert met is (left_out is None), (version_id, bar, left_out)
