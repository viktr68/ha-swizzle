"""What Swizzle answers when somebody asks Assist (SPEC §8b).

intent.py and llm.py are thin wrappers around the functions here. They answer from the store, and what
can be made is matching.py's to say. Two of them change something: `out_of` and `made`. Those never
guess: when a name could mean more than one thing, they change nothing and ask.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from homeassistant.auth.models import User
from homeassistant.core import Context
from homeassistant.util import dt as dt_util

from . import access, bars, bought, can_make, matching, mean, pour_logged, recipes, shopping, spoken
from .messages import SwizzleError
from .naming import Names
from .records import Record
from .spoken import Texts, capital
from .storage import SwizzleData


@dataclass
class Reply:
    """What to say, and whether anything was changed."""

    speech: str
    changed: bool = False


class Ask(Exception):
    """Stop and say this instead: a name nobody knows, or one that could mean several things."""

    def __init__(self, speech: str) -> None:
        super().__init__(speech)
        self.speech = speech


class Asked:
    """One question: the home it is about, the language, and the bar it names, if any."""

    def __init__(self, store: SwizzleData, t: Texts, said: str | None = None, bar: str | None = None) -> None:
        self.store = store
        self.data = store.data
        self.t = t
        self.names = Names(store.data, t.language)
        self.used = mean.in_use(store.data)
        self.shared = False  # what all bars share was asked for
        if said and not bar:
            said, bar = self._split(said)
        self.said = said or ""
        self.bar_id = self._bar(bar) if bar else None

    def _split(self, said: str) -> tuple[str, str | None]:
        """"a Negroni at the cellar bar": the end is a bar when there is one by that name."""
        words = said.split()
        for n in range(len(words) - 2, 0, -1):
            if words[n].casefold() in self.t.place_words:
                bar = " ".join(words[n + 1 :])
                if mean.the_bars(self.data, self.t.words, bar):
                    return " ".join(words[:n]), bar
        return said, None

    def _bar(self, said: str) -> str | None:
        found = mean.the_bars(self.data, self.t.words, said)
        if not found:
            if said.casefold() in self.t.table["words"]["shared"]:
                self.shared = True
                return None
            raise Ask(self.t("no_bar", name=said))
        if in_use := [one for one in found if one in self.used]:
            if len(in_use) == 1:
                return in_use[0]
            raise Ask(self.t("which_bar", list=self.t.join([self.names.bar(one) for one in in_use], "or")))
        raise Ask(self.t("bar_away", bar=self.names.bar(found[0])))

    @property
    def tell_bar(self) -> bool:
        """Whether an answer has to say which bar: there are several, and none was named."""
        return len(self.used) > 1 and self.bar_id is None

    def places(self) -> list[str | None]:
        """Where to look: the bar that was named, or every bar in use; and what all bars share."""
        if self.shared:
            return [None]
        return [*([self.bar_id] if self.bar_id else self.used), None]

    def things(self) -> mean.Things:
        things = mean.Things(self.data, self.t.words, self.t.language, self.said)
        if not things:
            raise Ask(self.t("no_thing", name=self.said))
        return things

    def named(self, things: mean.Things) -> str:
        """What was asked about, as it is written inside a sentence."""
        return things.brand or (self.names.inline(things.only) if things.only else self.said)

    def drink(self) -> tuple[str, Record]:
        """The drink, and the version that was named, else the house version."""
        found = mean.the_recipes(self.data, self.t.words, self.t.language, self.said)
        if not found:
            raise Ask(self.t("no_drink", name=self.said))
        if len(found) > 1:
            raise Ask(self.t("which_drink", list=self.t.some([self.names.drink(one) for one, _ in found])))
        drink_id, version_id = found[0]
        return drink_id, recipes.version(self.data, version_id) if version_id else recipes.house_version(self.data, drink_id)

    def ask_bar(self, places: list[str | None]) -> Ask:
        named = [self.names.bar(one) if one else self.t("shared") for one in places]
        return Ask(self.t("which_bar", list=self.t.join(named, "or")))


# --- What can I make? ----------------------------------------------------------


def _uses(data: Any, stock: matching.Stock, asked: str, wanted: str, seen: frozenset[str] = frozenset()) -> bool:
    """Whether a line asking for one ingredient can be met with another: a kind of it, or what it is
    made from. Limes are in what asks for lime juice."""
    if wanted in bars.line_up(data, asked) or asked in stock.up(wanted):
        return True
    sources = bars.ingredient(data, asked).get("from") or ()
    return any(one not in seen and _uses(data, stock, one, wanted, seen | {asked}) for one in sources)


def what_can_i_make(store: SwizzleData, t: Texts, thing: str | None, bar: str | None) -> Reply:
    """The drinks that can be made now; with one ingredient, and at one bar, when they are named."""
    asked = Asked(store, t, thing, bar)
    data, names, matches = asked.data, asked.names, store.matches
    wanted: set[str] = set()
    name = ""
    if asked.said:
        things = asked.things()
        wanted = {*things.ingredients, *(one["ingredient_id"] for one in things.items(asked.places()) if not one["unmixed"])}
        name = asked.named(things)
    stock = matching.Stock(data)

    def fits(place: Record) -> bool:
        asks = [line["ingredient_id"] for line in recipes.version(data, place["version_id"])["lines"]]
        asks += [swap["use"] for swap in can_make.swapped(matches, place)]
        return not asked.said or any(_uses(data, stock, ask, one) for ask in asks for one in wanted)

    def told(drink_id: str, place: Record) -> str:
        """The drink, and what stands in for what in it: that is never left out (SPEC §5)."""
        swaps = [t("instead", use=names.inline(one["use"]), what=names.inline(one["for"])) for one in can_make.swapped(matches, place)]
        name = names.drink(drink_id)
        return t("with_swap", drink=name, swaps=t.join(swaps)) if swaps else name

    said = []
    for bar_id in [asked.bar_id] if asked.bar_id else asked.used if asked.tell_bar else [None]:
        found = [
            told(drink_id, there[0])
            for drink_id, there in can_make.ready_drinks(data, matches, bar_id)
            if fits(there[0])
        ]
        if found:
            key = f"make{'_with' if name else ''}{'_at' if bar_id else ''}_{'one' if len(found) == 1 else 'other'}"
            where = names.bar(bar_id) if bar_id else ""
            said.append(t(key, n=len(found), list=t.some(found), bar=where, name=name))
    if said:
        return Reply(" ".join(said))
    key = f"make_none{'_with' if name else ''}{'_at' if asked.bar_id else ''}"
    none = t(key, name=name, bar=names.bar(asked.bar_id) if asked.bar_id else "")
    if not name and not asked.bar_id and matches["buy_next"]:
        none += " " + t("buy", name=capital(names.inline(matches["buy_next"][0]["ingredient_id"])))
    return Reply(none)


# --- How do I make a Negroni? ----------------------------------------------------


def how_to_make(store: SwizzleData, t: Texts, drink: str) -> Reply:
    """The house version or the one that was named, with the glass."""
    asked = Asked(store, t, drink)
    drink_id, version = asked.drink()
    several = len(recipes.versions_of(asked.data, drink_id)) > 1
    name = asked.names.drink(drink_id)
    title = t("recipe_name", drink=name, version=asked.names.version(version)) if several else t("recipe_name_only", drink=name)
    return Reply(f"{title} {spoken.recipe(t, asked.data, version, store.settings['units'])}")


# --- Do we have Campari? ---------------------------------------------------------


def do_we_have(store: SwizzleData, t: Texts, thing: str, bar: str | None) -> Reply:
    """What there is of something, here or at every bar in use; else what can be done about it."""
    asked = Asked(store, t, thing, bar)
    data, names, things = asked.data, asked.names, asked.things()
    places = asked.places()
    known = things.items(places)

    def where(item: Record) -> str:
        return names.bar(item["bar_id"]) if asked.tell_bar and item["bar_id"] else ""

    if here := [one for one in known if matching.on_hand(one)]:
        if len(here) > 1:
            told = [t("item_at", name=names.item_inline(one), bar=where(one)) if where(one) else names.item_inline(one) for one in here]
            return Reply(t("have_many", list=t.some(list(dict.fromkeys(told)))))
        item = here[0]
        low = "_low" if item["status"] == "low" and not item["spares"] else ""
        return Reply(t(f"have{low}{'_at' if where(item) else ''}", name=names.item_inline(item), bar=where(item)))

    only = things.only
    name = names.item_inline(known[0]) if len(known) == 1 and not only else asked.named(things)
    if only:
        stock = matching.Stock(data)
        ways = [stock.find(only, one) for one in places if one is not None]
        if made := next((way.made for way in ways if way and way.made and not way.fetch), None):
            sources = bars.ingredient(data, made)["from"]
            return Reply(t("have_made", name=name, list=t.join([names.inline(one) for one in sources])))
        if any(way and way.rule == "staple" and not way.fetch for way in ways):
            return Reply(t("have_staple", name=name))
    if known:
        return Reply(t("have_out", name=name))
    away = [one for one in things.items(set(data["bars"]) - set(asked.used)) if matching.on_hand(one)]
    if away and not asked.bar_id:
        return Reply(t("have_away", name=names.item_inline(away[0]), bar=names.bar(away[0]["bar_id"])))
    if asked.bar_id:
        return Reply(t("have_none_at", name=name, bar=names.bar(asked.bar_id)))
    return Reply(t("have_none", name=name))


# --- We're out of limes ------------------------------------------------------------


async def _listed(asked: Asked, text: str, what: Record | None, context: Context) -> str:
    """Put it on the shopping list, when there is one, and say how that went."""
    if asked.store.settings["shopping_list"] is None:
        return ""
    try:
        done = await shopping.async_add(asked.store, [text], context, {text: what} if what else None)
    except SwizzleError as err:
        return " " + asked.t("not_listed", why=asked.t.error(err))
    return " " + asked.t("listed" if done["added"] else "listed_already")


def _the_one(asked: Asked, items: list[Record]) -> Record:
    """The one item that is meant, or a question about which."""
    try:
        return mean.the_one(asked.names, asked.t.words, asked.said, items)
    except mean.Several as err:
        if err.bars:
            raise asked.ask_bar(err.bars) from err
        if len(err.named) == 1:
            raise Ask(asked.t("alike", name=err.named[0])) from err
        raise Ask(asked.t("which_item", list=asked.t.join(err.named, "or"))) from err


async def out_of(
    store: SwizzleData, t: Texts, thing: str, bar: str | None, user: User | None, context: Context
) -> Reply:
    """Mark something as out, and put it on the shopping list when one is set."""
    access.check_shared(store.data["settings"], user)
    asked = Asked(store, t, thing, bar)
    data, things = asked.data, asked.things()
    # What stands at the bar that was named, before what all of them share.
    known = things.items([asked.bar_id]) if asked.bar_id else []
    known = known or things.items(asked.places())
    listing = Names(data, store.hass.config.language)

    if not known:
        only, name = things.only, asked.named(things)
        if only and bars.ingredient(data, only).get("staple"):
            # Counted as always there, so nothing stands for it yet: now something does, and it is out.
            if asked.tell_bar and not asked.shared:
                raise asked.ask_bar([*asked.used])
            at = None if asked.shared else asked.bar_id or asked.used[0]
            new = bars.add_item(data, {"ingredient_id": only, "bar_id": at, "status": "out"}, user.id if user else None)
            store.async_changed()
            text = shopping.text_for(listing, ingredient_id=only)
            what = bought.what_for(data, [new["id"]], None)
            return Reply(t("out", name=name) + await _listed(asked, text, what, context), True)
        said = t("out_unknown", name=name)
        if only is None:
            return Reply(said)
        # A brand by name isn't any bottle of its kind.
        what = None if things.brand else bought.what_for(data, [], only)
        note = await _listed(asked, things.brand or shopping.text_for(listing, ingredient_id=only), what, context)
        return Reply(said + note, bool(note))

    still = [one for one in known if one["status"] != "out"]
    item = _the_one(asked, still or known)
    name = asked.names.item_inline(item)
    text = shopping.text_for(listing, item_id=item["id"])
    if not still:
        if item["spares"]:
            return Reply(f"{t('out_already', name=name)} {_spares(t, item)}")
        return Reply(t("out_already", name=name) + await _listed(asked, text, bought.what_for(data, [item["id"]], None), context))
    bars.set_status(data, item["id"], "out", dt_util.now().date())
    store.async_changed()
    several = len(asked.used) > 1 and item["bar_id"]
    said = t("out_at", name=name, bar=asked.names.bar(item["bar_id"])) if several else t("out", name=name)
    if item["spares"]:
        # The next bottle only has to be opened, so there is nothing to buy yet.
        return Reply(f"{said} {_spares(t, item)}", True)
    return Reply(said + await _listed(asked, text, bought.what_for(data, [item["id"]], None), context), True)


def _spares(t: Texts, item: Record) -> str:
    return t("out_spares_one" if item["spares"] == 1 else "out_spares_other", n=item["spares"])


# --- I made a Negroni --------------------------------------------------------------


def made(store: SwizzleData, t: Texts, drink: str, bar: str | None, user: User | None) -> Reply:
    """Log a pour of the house version, or of the one that was named. It is the speaker's own, so a read-only user may (SPEC §10)."""
    asked = Asked(store, t, drink, bar)
    drink_id, version = asked.drink()
    version_id = version["id"]
    places = [asked.bar_id] if asked.bar_id else mean.places_to_make(asked.data, store.matches, version_id)
    if len(places) > 1:
        raise asked.ask_bar([*places])
    values = {"version_id": version_id, "bar_id": places[0]}
    pour_logged.async_log(store, values, user.id if user else None, user.name if user else None)
    store.async_changed()
    name = asked.names.drink(drink_id)
    several = len(asked.used) > 1
    return Reply(t("made_at", drink=name, bar=asked.names.bar(places[0])) if several else t("made", drink=name), True)
