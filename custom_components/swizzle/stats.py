"""What the log says about the drinks, not about who had them (SPEC §7c: Stats, your taste, your year).

Every figure counts times that something was made: a pour in the log is one, however many it was for.
Nothing here adds up drinks, amounts, days or people, and nobody's name or rating is in an answer but the
viewer's own taste. Plain functions on the store's data, worked out each time they are asked for.

The answers say which drink, version or bottle something is about by its id, and the panel names it. What
was deleted since goes by the name the log kept.
"""

from __future__ import annotations

from collections import Counter
from collections.abc import Callable, Iterable
from datetime import date, datetime
from typing import Any

from . import amounts, bars, can_make, pours, recipes, strength
from .records import Data, Record

YEAR, THIS_YEAR, ALL = "12m", "year", "all"
PERIODS = (YEAR, THIS_YEAR, ALL)
MOST = 10  # rows in a list
NEEDED = 10  # rated pours before there is a taste to speak of
TASTES = ("sour", "sweet", "bitter", "herbal", "fruity", "spicy", "smoky", "creamy")
DECEMBER = 12  # when the look back at the year that is on begins


def day_of(moment: str, now: datetime) -> date:
    """The day something was, where the home is."""
    return datetime.fromisoformat(moment).astimezone(now.tzinfo).date()


def _begins(period: str, today: date) -> date | None:
    """The first day of a period. Twelve months are this one and the eleven before it."""
    if period == ALL:
        return None
    if period == THIS_YEAR or today.month == DECEMBER:
        return date(today.year, 1, 1)
    return date(today.year - 1, today.month + 1, 1)


# --- What a pour was ---------------------------------------------------------------


def _drink(pour: Record) -> Record:
    """Which drink it was, by id, else by the name it had."""
    if pour["drink_id"] is not None:
        return {"drink_id": pour["drink_id"], "name": None}
    return {"drink_id": None, "name": (pour["gone"] or {}).get("drink")}


def _version(pour: Record) -> Record:
    if pour["version_id"] is not None:
        return {"version_id": pour["version_id"], "name": None}
    return {"version_id": None, "name": (pour["gone"] or {}).get("version")}


def _thing(data: Data, pour: Record) -> Record:
    """What was served as it is: the same thing at two bars, or bought again, is one (SPEC §4a)."""
    of = data["items"][pour["item_id"]] if pour["item_id"] is not None else pour["gone"]
    return {key: of.get(key) for key in bars.SAME_THING}


def _made_of(data: Data, pour: Record) -> list[Record]:
    """What went into the glass: as it was made that time, else as the recipe says."""
    if pour["changes"] is not None:
        return pour["changes"]["lines"]
    return recipes.version(data, pour["version_id"])["lines"] if pour["version_id"] is not None else []


def _spirit(data: Data, pour: Record) -> str | None:
    """The base spirit, as the household's drinks are told apart everywhere (SPEC §8c): None for a drink
    without alcohol, or on wine or a liqueur alone."""
    if not (lines := _made_of(data, pour)):
        return None
    root = bars.line_up(data, can_make.base(data, {"lines": lines}))[-1]
    return root if bars.ingredient(data, root)["kind"] == "spirit" else None


def _families(data: Data, pour: Record) -> list[str]:
    return recipes.drink(data, pour["drink_id"])["families"] if pour["drink_id"] is not None else []


# --- Counting and rating -------------------------------------------------------------


def _key(what: Record) -> tuple[Any, ...]:
    return tuple(what.values())


def _together(some: Iterable[Record], what: Callable[[Record], Record]) -> list[tuple[Record, list[Record]]]:
    """Pours of the same thing together, in the order they were first made."""
    found: dict[tuple[Any, ...], tuple[Record, list[Record]]] = {}
    for pour in some:
        one = what(pour)
        found.setdefault(_key(one), (one, []))[1].append(pour)
    return list(found.values())


def _stars(some: list[Record]) -> Record | None:
    """What everybody thought, on average, and from how many pours."""
    rated = [pour for pour in some if pour["ratings"]]
    given = [stars for pour in rated for stars in pour["ratings"].values()]
    return {"stars": round(sum(given) / len(given), 2), "pours": len(rated)} if given else None


def _by_stars(together: list[tuple[Record, list[Record]]]) -> list[Record]:
    """The best first; of two as good, the one that more ratings say so of, then the latest."""
    rated = [(one | stars, some) for one, some in together if (stars := _stars(some))]
    rated.sort(key=lambda pair: (pair[0]["stars"], pair[0]["pours"], pair[1][-1]["made_on"]), reverse=True)
    return [one for one, _ in rated]


def _most(counted: Counter) -> list[tuple[Any, int]]:
    """The most first, and what isn't one of the kinds last."""
    return sorted(counted.items(), key=lambda pair: (pair[0] is None, -pair[1], str(pair[0])))


def _which_won(made: list[Record]) -> list[Record]:
    """Drinks of which two versions or more were rated: the versions, the best first."""
    found = []
    for drink, some in _together(made, _drink):
        versions = _by_stars(_together(some, _version))
        if len(versions) > 1:
            found.append({**drink, "versions": versions[:MOST]})
    return sorted(found, key=lambda one: -sum(version["pours"] for version in one["versions"]))[:MOST]


def _first_time(everything: list[Record], among: Callable[[str], bool], now: datetime) -> list[Record]:
    """Drinks made for the first time ever in a period, the latest first, and which day that was."""
    firsts = [(drink, some[0]["made_on"]) for drink, some in _together(everything, _drink)]
    return [{**drink, "on": day_of(first, now).isoformat()} for drink, first in reversed(firsts) if among(first)]


# --- Your taste -----------------------------------------------------------------------


def _tastes(data: Data, pour: Record) -> dict[str, float] | None:
    """How much a drink tastes of each, 0 to 3: that of what is in it, by how much of it there is. None
    when nothing is known of anything in it."""
    known, whole = False, 0.0
    tastes = dict.fromkeys(TASTES, 0.0)
    for line in _made_of(data, pour):
        ml = amounts.poured(line, 1)
        if line["optional"] or line["how"] == strength.BESIDE or not ml:
            continue
        whole += ml
        if own := bars.inherited(data, line["ingredient_id"], "tastes"):
            known = True
            for taste, much in own.items():
                tastes[taste] += ml * much
    return {taste: much / whole for taste, much in tastes.items()} if known else None


def _average(some: list[dict[str, float]]) -> Record:
    tastes = {taste: round(sum(one[taste] for one in some) / len(some), 2) for taste in some[0]} if some else {}
    return {"pours": len(some), "tastes": tastes}


def taste(data: Data, made: list[Record], user_id: str) -> Record:
    """The drinks somebody rated above their own average next to the rest (SPEC §7c). Nobody else's
    ratings count, and nothing is said before there are ten."""
    rated = [
        (pour["ratings"][user_id], tastes)
        for pour in made
        if user_id in pour["ratings"] and (tastes := _tastes(data, pour)) is not None
    ]
    if len(rated) < NEEDED:
        return {"pours": len(rated), "needed": NEEDED, "average": None, "high": None, "rest": None}
    average = sum(stars for stars, _ in rated) / len(rated)
    return {
        "pours": len(rated),
        "needed": NEEDED,
        "average": round(average, 2),
        "high": _average([tastes for stars, tastes in rated if stars > average]),
        "rest": _average([tastes for stars, tastes in rated if stars <= average]),
    }


# --- The answers -----------------------------------------------------------------------


def _log(data: Data) -> tuple[list[Record], list[Record]]:
    """The drinks that were made, and what was served as it is, the oldest first."""
    everything = sorted(data["pours"].values(), key=lambda pour: datetime.fromisoformat(pour["made_on"]))
    return [one for one in everything if not pours.is_served(one)], [one for one in everything if pours.is_served(one)]


def years(data: Data, now: datetime) -> list[int]:
    """The years there is a look back at, the latest first. The one that is on, from December."""
    moments = [one["made_on"] for one in data["pours"].values()] + [one["started_at"] for one in data["evenings"].values()]
    found = {day_of(moment, now).year for moment in moments}
    today = now.date()
    return sorted((one for one in found if one < today.year or one == today.year and today.month == DECEMBER), reverse=True)


def _is_version(number: Record) -> bool:
    """Whether a number of a blind test was a version of a drink."""
    return number["version_id"] is not None or bool((number["gone"] or {}).get("version"))


def stats(data: Data, period: str, user_id: str, now: datetime) -> Record:
    """The figures for a period. `now` is in the home's time zone."""
    begins, today = _begins(period, now.date()), now.date()

    def among(moment: str) -> bool:
        # A clock on a tablet can be a little ahead, so a pour can be a few minutes into the new year.
        return begins is None or begins <= day_of(moment, now) <= today

    all_made, all_served = _log(data)
    made = [one for one in all_made if among(one["made_on"])]
    served = [one for one in all_served if among(one["made_on"])]
    drinks = _together(made, _drink)
    families = Counter(family for pour in made for family in _families(data, pour) or [None])
    spirits = Counter(_spirit(data, pour) for pour in made)
    most = sorted(drinks, key=lambda pair: (len(pair[1]), pair[1][-1]["made_on"]), reverse=True)
    new = _first_time(all_made, among, now)
    return {
        "period": period,
        "from": begins and begins.isoformat(),
        "years": years(data, now),
        "made": len(made),
        "drinks": len(drinks),
        "families": [{"family": one, "pours": count} for one, count in _most(families)],
        "spirits": [{"ingredient_id": one, "pours": count} for one, count in _most(spirits)],
        "most_made": [{**drink, "pours": len(some)} for drink, some in most[:MOST]],
        "best": _by_stars(drinks)[:MOST],
        "best_served": _by_stars(_together(served, lambda pour: _thing(data, pour)))[:MOST],
        "new": {"count": len(new), "drinks": new[:MOST]},
        "won": _which_won(made),
        # Their scores are the test's alone (SPEC §7c), so only which tests they were.
        "blind_tests": [
            one["id"]
            for one in sorted(data["blind_tests"].values(), key=lambda one: one["revealed_at"] or "", reverse=True)
            if one["revealed_at"] and among(one["revealed_at"]) and any(map(_is_version, one["numbers"]))
        ],
        "taste": taste(data, made, user_id),
    }


def year(data: Data, which: int, user_id: str, now: datetime) -> Record:
    """A look back at one year: which drinks and which occasions, never how much."""

    def among(moment: str) -> bool:
        return day_of(moment, now).year == which

    offered = years(data, now)
    if which not in offered:
        return {"year": which, "years": offered, "there": False, "waits": (which, 12) > (now.year, now.month)}
    all_made, all_served = _log(data)
    made = [one for one in all_made if among(one["made_on"])]
    drinks = _together(made, _drink)
    new = _first_time(all_made, among, now)
    most = max(drinks, key=lambda pair: (len(pair[1]), pair[1][-1]["made_on"]), default=None)
    mine = set(data["favourites"].get(user_id, ()))
    evenings = sorted((one for one in data["evenings"].values() if among(one["started_at"])), key=lambda one: one["started_at"])
    pictures = [(one["made_on"], one["photo_ids"]) for one in (*all_made, *all_served) if among(one["made_on"])]
    pictures += [(one["started_at"], one["photo_ids"]) for one in evenings]
    pictures.sort(key=lambda pair: datetime.fromisoformat(pair[0]))
    return {
        "year": which,
        "years": offered,
        "there": True,
        "new": {"count": len(new), "drinks": new},
        "best": _by_stars(drinks)[:5],
        # One made once is no more made than another.
        "most_made": most[0] if most and len(most[1]) > 1 else None,
        "favourites": [one["version_id"] for one, _ in _together(made, _version) if one["version_id"] in mine],
        # The panel tells which of them is furthest from what it is based on (frontend/src/stats.ts).
        "versions": [one["id"] for one in data["versions"].values() if among(one["created_at"])],
        "evenings": [one["id"] for one in evenings],
        "photos": list(dict.fromkeys(photo for _, ids in pictures for photo in ids)),
    }
