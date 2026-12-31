"""Stats, your taste and your year (SPEC §7c), against a log counted by hand.

The home is in New York and it is 10 January 2027 there. The log below is written out with the day each
was made there, and what every figure should be is counted from it on paper, not by the code.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any
from zoneinfo import ZoneInfo

import pytest

from custom_components.swizzle import bars, blinds, evenings, pours, recipes, stats
from custom_components.swizzle.storage import empty_data

HOME = ZoneInfo("America/New_York")
NOW = datetime(2027, 1, 10, 20, 0, tzinfo=HOME)
ME, YOU = "me", "you"


def _at(day: str, time: str = "20:00") -> str:
    return pours.utc(datetime.fromisoformat(f"{day}T{time}").replace(tzinfo=HOME))


@pytest.fixture
def data() -> dict[str, Any]:
    data = empty_data()
    bars.ensure_start(data, "en")
    return data


@pytest.fixture
def home(data) -> str:
    return next(iter(data["bars"]))


def _pour(data, home, day: str, version_id: str | None = None, time: str = "20:00", mine=None, yours=None, **values) -> dict[str, Any]:
    made = {"bar_id": home, "made_on": _at(day, time), **values}
    if version_id:
        made["version_id"] = version_id
    pour = pours.log(data, made, ME, NOW)
    pour["ratings"] = {who: stars for who, stars in ((ME, mine), (YOU, yours)) if stars is not None}
    return pour


@pytest.fixture
def log(data, home) -> dict[str, Any]:
    """Fourteen pours. What is marked is deleted afterwards.

         day in New York        what                        stars me / you
     1   2025-12-31 23:30       Daiquiri                    4 / -       (04:30 on 1 January in UTC)
     2   2026-01-01 00:10       Negroni                     - / -
     3   2026-01-31             Gin and tonic               3 / -       (just before the twelve months)
     4   2026-02-01             Dry martini, classic        3 / 4       (their first day)
     5   2026-05-02             Dry martini, fifty-fifty    5 / 4
     6   2026-05-03             Dry martini, fifty-fifty    4 / -       for four people
     7   2026-06-01             Hot stuff (own, deleted)    5 / -       tequila; one version
     8   2026-06-02             Hot stuff (own, deleted)    4 / -
     9   2026-07-01             Negroni, "Ours" (deleted)   2 / 2
    10   2026-07-02             Negroni, classic            4 / 3
    11   2026-08-01             Shirley Temple              - / -
    12   2026-08-02             IPA "Quagga" (deleted)      5 / -       served as it is, a pint for two
    13   2026-12-31 23:59       Aperol Spritz               - / 5       (04:59 on 1 January in UTC)
    14   2027-01-05             Daiquiri, made with gin     3.5 / -
    """
    line = lambda what, amount: {"ingredient_id": what, "amount": amount, "unit": "ml"}  # noqa: E731
    own = recipes.add_drink(data, {"name": "Hot stuff", "families": ["sour"]}, {"name": "First", "glass": "coupe", "lines": [line("tequila", 50), line("lime_juice", 25)]}, ME)
    hot = recipes.versions_of(data, own["id"])[0]["id"]
    ours = recipes.add_version(data, "negroni", {"name": "Ours", "glass": "rocks", "lines": [line("mezcal", 40), line("campari", 20)]}, ME)["id"]
    ipa = bars.add_item(data, {"bar_id": home, "ingredient_id": "ipa", "label": "Quagga"}, ME)["id"]
    there = {
        1: _pour(data, home, "2025-12-31", "daiquiri.classic", "23:30", mine=4),
        2: _pour(data, home, "2026-01-01", "negroni.classic", "00:10"),
        3: _pour(data, home, "2026-01-31", "gin_and_tonic.classic", mine=3),
        4: _pour(data, home, "2026-02-01", "dry_martini.classic", "00:00", mine=3, yours=4),
        5: _pour(data, home, "2026-05-02", "dry_martini.fifty_fifty", mine=5, yours=4),
        6: _pour(data, home, "2026-05-03", "dry_martini.fifty_fifty", mine=4, servings=4),
        7: _pour(data, home, "2026-06-01", hot, mine=5),
        8: _pour(data, home, "2026-06-02", hot, mine=4),
        9: _pour(data, home, "2026-07-01", ours, mine=2, yours=2),
        10: _pour(data, home, "2026-07-02", "negroni.classic", mine=4, yours=3),
        11: _pour(data, home, "2026-08-01", "shirley_temple.classic"),
        12: _pour(data, home, "2026-08-02", item_id=ipa, mine=5, servings=2),
        13: _pour(data, home, "2026-12-31", "aperol_spritz.classic", "23:59", yours=5),
        14: _pour(
            data, home, "2027-01-05", "daiquiri.classic", mine=3.5,
            changes={"lines": [line("gin", 60), line("lime_juice", 20)], "garnish": []},
        ),
    }  # fmt: skip
    recipes.delete_drink(data, own["id"])
    recipes.delete_version(data, ours)
    bars.delete_item(data, ipa)
    return there


def _drinks(rows: list[dict[str, Any]], *keys: str) -> list[tuple[Any, ...]]:
    return [(one["drink_id"] or f"gone: {one['name']}", *(one[key] for key in keys)) for one in rows]


def test_twelve_months(data, log) -> None:
    """From 1 February 2026: pours 4 to 11, 13 and 14; the beer is no drink that was made."""
    found = stats.stats(data, "12m", ME, NOW)
    assert (found["from"], found["made"], found["drinks"]) == ("2026-02-01", 10, 6)
    # Shirley Temple is in two families. Of the deleted drink nobody knows it any more.
    assert [(one["family"], one["pours"]) for one in found["families"]] == [
        ("stirred_strong", 5), ("highball", 1), ("non_alcoholic", 1), ("sour", 1), ("spritz", 1), (None, 2),
    ]  # fmt: skip
    # Gin: 4, 5, 6, 10, and 14 as it was made. Agave: 7, 8 and 9, also now that their recipes are gone.
    assert [(one["ingredient_id"], one["pours"]) for one in found["spirits"]] == [("gin", 5), ("agave_spirit", 3), (None, 2)]
    assert _drinks(found["most_made"], "pours") == [
        ("dry_martini", 3), ("negroni", 2), ("gone: Hot stuff", 2),
        ("daiquiri", 1), ("aperol_spritz", 1), ("shirley_temple", 1),
    ]  # fmt: skip
    # Dry martini (3 + 4 + 5 + 4 + 4) / 5 and Negroni (2 + 2 + 4 + 3) / 4.
    assert _drinks(found["best"], "stars", "pours") == [
        ("aperol_spritz", 5, 1), ("gone: Hot stuff", 4.5, 2), ("dry_martini", 4, 3), ("daiquiri", 3.5, 1), ("negroni", 2.75, 2),
    ]  # fmt: skip
    assert found["best_served"] == [
        {"ingredient_id": "ipa", "label": "Quagga", "producer": None, "vintage": None, "stars": 5, "pours": 1}
    ]
    # The Daiquiri was tried in 2025 and the Negroni in January.
    assert found["new"]["count"] == 4
    assert _drinks(found["new"]["drinks"], "on") == [
        ("aperol_spritz", "2026-12-31"), ("shirley_temple", "2026-08-01"), ("gone: Hot stuff", "2026-06-01"), ("dry_martini", "2026-02-01"),
    ]  # fmt: skip
    martini, negroni = found["won"]
    assert martini["drink_id"] == "dry_martini"
    # (5 + 4 + 4) / 3, and (3 + 4) / 2.
    assert [(one["version_id"], one["stars"], one["pours"]) for one in martini["versions"]] == [
        ("dry_martini.fifty_fifty", 4.33, 2), ("dry_martini.classic", 3.5, 1),
    ]  # fmt: skip
    assert [(one["version_id"], one["name"], one["stars"], one["pours"]) for one in negroni["versions"]] == [
        ("negroni.classic", None, 3.5, 1), (None, "Ours", 2, 1),
    ]  # fmt: skip


def test_this_year_begins_at_midnight_at_home(data, log) -> None:
    found = stats.stats(data, "year", ME, NOW)
    assert (found["from"], found["made"], found["new"]["count"]) == ("2027-01-01", 1, 0)
    assert [(one["ingredient_id"], one["pours"]) for one in found["spirits"]] == [("gin", 1)]


def test_all_time(data, log) -> None:
    found = stats.stats(data, "all", ME, NOW)
    assert (found["from"], found["made"], found["drinks"], found["new"]["count"]) == (None, 13, 7, 7)
    # Rum is only in pour 1: pour 14 was made with gin.
    assert [(one["ingredient_id"], one["pours"]) for one in found["spirits"]] == [("gin", 7), ("agave_spirit", 3), ("rum", 1), (None, 2)]
    assert _drinks(found["best"], "stars", "pours")[3:] == [("daiquiri", 3.75, 2), ("gin_and_tonic", 3, 1), ("negroni", 2.75, 2)]


@pytest.mark.parametrize(
    ("month", "begins"), [(1, "2026-02-01"), (6, "2026-07-01"), (11, "2026-12-01"), (12, "2027-01-01")]
)
def test_twelve_months_are_this_one_and_eleven_before(data, month, begins) -> None:
    now = datetime(2027, month, 28, 12, 0, tzinfo=HOME)
    assert stats.stats(data, "12m", ME, now)["from"] == begins


def test_a_year_looked_back_at(data, home, log) -> None:
    """2026: pours 2 to 13."""
    log[5]["photo_ids"], log[12]["photo_ids"], log[1]["photo_ids"] = ["b"], ["d"], ["last year"]
    late = evenings.save(data, {"bar_id": home, "started_at": _at("2026-12-31", "22:00"), "ended_at": _at("2027-01-01", "02:00")}, None, ME, NOW)
    early = evenings.save(data, {"bar_id": home, "started_at": _at("2026-05-02", "18:00"), "ended_at": _at("2026-05-02", "19:00")}, None, ME, NOW)
    evenings.save(data, {"bar_id": home, "started_at": _at("2025-12-31", "22:00"), "ended_at": _at("2026-01-01", "02:00")}, None, ME, NOW)
    early["photo_ids"], late["photo_ids"] = ["a", "b"], ["e"]
    data["favourites"] = {ME: ["negroni.classic", "sidecar.classic"], YOU: ["dry_martini.classic"]}
    line = {"ingredient_id": "gin", "amount": 4, "unit": "cl"}
    made = [recipes.add_version(data, "negroni", {"name": str(at), "glass": "rocks", "lines": [line]}, ME) for at in range(3)]
    for version, moment in zip(made, (_at("2026-12-31", "23:59"), _at("2025-12-31", "23:59"), _at("2027-01-01", "00:00")), strict=True):
        version["created_at"] = moment

    found = stats.year(data, 2026, ME, NOW)
    assert (found["there"], found["years"]) == (True, [2026, 2025])
    # All but the Daiquiri, which was tried on the last evening of 2025.
    assert found["new"]["count"] == 6
    assert _drinks(found["new"]["drinks"]) == [
        ("aperol_spritz",), ("shirley_temple",), ("gone: Hot stuff",), ("dry_martini",), ("gin_and_tonic",), ("negroni",),
    ]  # fmt: skip
    assert _drinks(found["best"], "stars")[0] == ("aperol_spritz", 5)
    # The Dry martini three times (4, 5 and 6) and so the Negroni (2, 9 and 10), which was the later one.
    assert found["most_made"] == {"drink_id": "negroni", "name": None}
    assert found["favourites"] == ["negroni.classic"]
    assert found["versions"] == [made[0]["id"]]
    assert found["evenings"] == [early["id"], late["id"]]
    assert found["photos"] == ["a", "b", "d", "e"]


def test_the_year_that_is_on_waits_for_december(data, log) -> None:
    pour = log[14]
    assert stats.years(data, NOW) == [2026, 2025]
    assert stats.year(data, 2027, ME, NOW) == {"year": 2027, "years": [2026, 2025], "there": False, "waits": True}
    assert stats.year(data, 2024, ME, NOW)["waits"] is False
    last_of_november = datetime(2027, 11, 30, 23, 59, tzinfo=HOME)
    assert 2027 not in stats.years(data, last_of_november)
    december = datetime(2027, 12, 1, 0, 0, tzinfo=HOME)
    # A December with nothing in the log isn't one to wait for.
    assert stats.year(empty_data(), 2027, ME, december) == {"year": 2027, "years": [], "there": False, "waits": False}
    assert stats.years(data, december) == [2027, 2026, 2025]
    # With nothing in it there is nothing to look back at.
    pours.delete(data, pour["id"])
    assert stats.years(data, december) == [2026, 2025]


def test_nothing_was_ever_made(data) -> None:
    found = stats.stats(data, "12m", ME, NOW)
    assert (found["made"], found["drinks"], found["years"], found["blind_tests"]) == (0, 0, [], [])
    assert not any(found[key] for key in ("families", "spirits", "most_made", "best", "best_served", "won"))
    assert found["taste"] == {"pours": 0, "needed": 10, "average": None, "high": None, "rest": None}
    assert stats.year(data, 2026, ME, NOW)["there"] is False


# --- Your taste ---------------------------------------------------------------------


def _rated(data, home, version_id: str, *stars: float, who: str = "mine") -> None:
    for one in stars:
        _pour(data, home, "2026-05-01", version_id, **{who: one})


def test_your_taste_by_hand(data, home) -> None:
    """Six Negronis with 5 stars and four Gin and tonics with 3: the average is (30 + 12) / 10 = 4.2.

    A Negroni is 30 ml each of gin (herbal 2), Campari (sweet 2, bitter 3, fruity 1) and sweet vermouth.
    A Gin and tonic is 50 ml gin and 150 ml tonic water (sweet 1, bitter 2): herbal 50 * 2 / 200,
    sweet 150 / 200, bitter 300 / 200.
    """
    _rated(data, home, "negroni.classic", *[5] * 6)
    _rated(data, home, "gin_and_tonic.classic", *[3] * 4)
    vermouth = bars.inherited(data, "sweet_vermouth", "tastes")
    found = stats.stats(data, "all", ME, NOW)["taste"]
    assert (found["pours"], found["average"], found["high"]["pours"], found["rest"]["pours"]) == (10, 4.2, 6, 4)
    assert {taste: much for taste, much in found["rest"]["tastes"].items() if much} == {"sweet": 0.75, "bitter": 1.5, "herbal": 0.5}
    high = found["high"]["tastes"]
    assert high["bitter"] == round((3 + vermouth.get("bitter", 0)) / 3, 2)
    assert high["herbal"] == round((2 + vermouth.get("herbal", 0)) / 3, 2)
    assert high["sour"] == 0


def test_your_taste_is_your_own(data, home) -> None:
    """Nine of mine and any number of somebody else's say nothing yet, and nothing of theirs shows."""
    _rated(data, home, "negroni.classic", *[5] * 9)
    _rated(data, home, "gin_and_tonic.classic", *[1] * 12, who="yours")
    found = stats.stats(data, "all", ME, NOW)["taste"]
    assert (found["pours"], found["high"]) == (9, None)
    _rated(data, home, "negroni.classic", 4)
    found = stats.stats(data, "all", ME, NOW)["taste"]
    assert (found["pours"], found["high"]["pours"], found["rest"]["pours"]) == (10, 9, 1)
    assert found["rest"]["tastes"] == found["high"]["tastes"]


def test_your_taste_with_every_drink_as_good(data, home) -> None:
    _rated(data, home, "negroni.classic", *[4] * 10)
    found = stats.stats(data, "all", ME, NOW)["taste"]
    assert found["high"] == {"pours": 0, "tastes": {}}
    assert found["rest"]["pours"] == 10


def test_your_taste_leaves_out_what_is_served_and_what_nobody_knows(data, home) -> None:
    item = bars.add_item(data, {"bar_id": home, "ingredient_id": "ipa"}, ME)["id"]
    for _ in range(10):
        _pour(data, home, "2026-05-01", item_id=item, mine=5)
        _pour(
            data, home, "2026-05-01", "negroni.classic", mine=5,
            changes={"lines": [{"ingredient_id": "vodka", "amount": 40, "unit": "ml"}], "garnish": []},
        )  # fmt: skip
    assert stats.stats(data, "all", ME, NOW)["taste"]["pours"] == 0


# --- What it never says --------------------------------------------------------------


def test_blind_tests_stay_apart(data, home) -> None:
    """Their scores are in no figure (SPEC §7c), and one that isn't revealed isn't spoken of."""
    versions = [{"version_id": one, "item_id": None} for one in ("dry_martini.classic", "dry_martini.fifty_fifty")]
    test = blinds.start(data, {"bar_id": home, "numbers": versions}, ME)
    blinds.score(data, test["id"], YOU, [5, 1])
    before = stats.stats(data, "all", YOU, NOW)
    assert (before["blind_tests"], before["best"], before["won"], before["taste"]["pours"]) == ([], [], [], 0)
    blinds.reveal(data, test["id"], ME, NOW)
    after = stats.stats(data, "all", YOU, NOW)
    assert after == {**before, "blind_tests": [test["id"]]}


def test_nobody_is_named_and_nothing_is_added_up_by_day_or_amount(data, log) -> None:
    """Four people's Dry martinis are one time that it was made, and no answer has a user or a sum of
    servings, ml or money in it."""
    answers = [stats.stats(data, period, YOU, NOW) for period in stats.PERIODS] + [stats.year(data, 2026, YOU, NOW)]
    for answer in answers:
        text = repr(answer)
        assert ME not in text.replace("name", "").replace("most_made", "").split("'") and YOU not in text.split("'")
        for word in ("serving", "ml", "units", "price", "week", "per_", "made_by", "made_on"):
            assert word not in text
