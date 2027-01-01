"""Importing a file (SPEC §11a): first a look at what it would do, then doing just that.

`merge` and `add_recipe` are plain functions: they work on a copy of the store's data, and say what is
new, what is here already and what differs. The look and the import are the same function, so what was
shown is what is written. Nothing is ever deleted.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from copy import deepcopy
from dataclasses import dataclass, field
from datetime import datetime
from http import HTTPStatus
import json
import re
import tempfile
from typing import IO, Any
from uuid import uuid4
import zipfile
import zlib

from aiohttp import web

from homeassistant.auth.models import User
from homeassistant.components.http import KEY_HASS, KEY_HASS_USER, HomeAssistantView
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later
from homeassistant.util import dt as dt_util

from . import access, bars, catalog, evenings, filed, phones, photos, recipes, records
from .const import SIGNAL_REPLACED
from .messages import SwizzleError
from .naming import Names
from .outgoing import JSON_NAME, PHOTO_NAME, refuse, store_of
from .records import Data, Record
from .storage import SwizzleData, empty_data

URL = "/api/swizzle/import"
KEPT_FOR = 15 * 60  # seconds: how long a look can be acted on

LARGEST = 500 * 1024 * 1024  # bytes
LARGEST_JSON = 50 * 1024 * 1024
LARGEST_UNPACKED = 2 * 1024 * 1024 * 1024
MOST_FILES = 50_000
NAMED = 100  # how many of a sort are told by name

# What is counted, and how it is told: the changes to what is built in are one sort to the user.
SORTS = {
    "bars": "bars",
    "items": "items",
    "ingredients": "ingredients",
    "ingredient_overrides": "changes",
    "drinks": "drinks",
    "drink_overrides": "changes",
    "version_overrides": "changes",
    "versions": "versions",
    "pours": "pours",
    "batches": "batches",
    "wants": "wants",
    "menus": "menus",
    "collections": "collections",
    "evenings": "evenings",
    "plans": "evenings",
    "blind_tests": "blind_tests",
}
CHOICES = ("units", "weights", "scale", "shopping_list", "shopping_low", "glass_ml")


# --- A backup ------------------------------------------------------------------------


def is_empty(data: Data) -> bool:
    """Whether nothing was ever put in: only the bar every home starts with."""
    return len(data["bars"]) == 1 and not any(
        data[name] for name in empty_data() if name not in ("bars", "favourites", "settings", "photos", *filed.OF_THIS_HOME)
    ) and not any(data["favourites"].values())


def _as_people_here(data: Data, people: dict[str, str]) -> None:
    """What was somebody's there is somebody's here."""

    def who[T](one: T) -> T | str:
        return people.get(one, one) if isinstance(one, str) else one

    for name in filed.RECORDS:
        for record in data[name].values():
            if "created_by" in record:
                record["created_by"] = who(record["created_by"])
    for pour in data["pours"].values():
        pour["made_by"] = who(pour["made_by"])
        pour["ratings"] = {who(one): stars for one, stars in pour["ratings"].items()}
    for test in data["blind_tests"].values():
        test["scores"] = {who(one): scores for one, scores in test["scores"].items()}
    favourites: dict[str, list[str]] = {}
    for one, ids in data["favourites"].items():
        favourites[who(one)] = list(dict.fromkeys([*favourites.get(who(one), []), *ids]))
    data["favourites"] = favourites
    data["settings"]["read_only_users"] = [who(one) for one in data["settings"]["read_only_users"]]


def _places(new: Data, theirs: Data, take_sensors: bool) -> tuple[list[str], bool]:
    """Add the places that aren't here. Every home starts with a Shelf and a Fridge of its own, so one
    by the same name is the same place. What is here already keeps its sensor (SPEC §6c) unless they are to be
    taken. Returns the names of the new ones, and whether a sensor in the file is another than the one here."""
    here = new["settings"].setdefault("locations", [])
    ids, named = {one["id"] for one in here}, {one["name"].strip().casefold(): one["id"] for one in here}
    is_here: dict[str, str] = {}
    added, sensors = [], {}
    for place in theirs["settings"]["locations"]:
        if place["id"] in ids:
            sensors[place["id"]] = place["sensor"]
            continue
        if (same := named.get(place["name"].strip().casefold())) is not None:
            is_here[place["id"]] = same
            sensors.setdefault(same, place["sensor"])
        else:
            here.append(place)
            added.append(place["name"])
    for one in (*theirs["items"].values(), *theirs["batches"].values()):
        one["location"] = is_here.get(one["location"], one["location"])
    others = [one for one in here if sensors.get(one["id"]) and sensors[one["id"]] != one.get("sensor")]
    if take_sensors:
        for one in others:
            one["sensor"] = sensors[one["id"]]
    return added, bool(others)


def _with_theirs(ours: Record, theirs: Record) -> Record:
    """A record that is here, as the file has it. Photos, ratings and the drinks of a collection
    are only ever added to."""
    merged = {**theirs}
    if "photo_ids" in ours or "photo_ids" in theirs:
        merged["photo_ids"] = list(dict.fromkeys([*theirs.get("photo_ids", ()), *ours.get("photo_ids", ())]))
        if not merged["photo_ids"] and "photo_ids" not in ours:
            del merged["photo_ids"]
    if "drink_ids" in ours:
        merged["drink_ids"] = list(dict.fromkeys([*theirs["drink_ids"], *ours["drink_ids"]]))
    if "ratings" in ours:
        merged["ratings"] = {**theirs["ratings"], **ours["ratings"]}
    return merged


def _same(one: Record, other: Record) -> bool:
    apart = ("updated_at",)
    return {k: v for k, v in one.items() if k not in apart} == {k: v for k, v in other.items() if k not in apart}


def _kinds(new: Data) -> None:
    """What is under something is of its kind, also when one of them came from the file."""
    own = new["ingredients"]
    for record in own.values():
        seen, top = {record["id"]}, record
        while (above := top["parent_id"]) is not None:
            if above in seen:
                raise SwizzleError("import_loop", name=record["name"])
            seen.add(above)
            top = own.get(above) or {**catalog.INGREDIENTS[above], "parent_id": None}
        record["kind"] = top["kind"]


def merge(
    data: Data,
    given: Data,
    *,
    language: str,
    people: dict[str, str] | None = None,
    users: list[Record] | None = None,
    photo_ids: frozenset[str] = frozenset(),
    theirs: bool = False,
    in_use: Record | None = None,
) -> tuple[Data, Record, set[str]]:
    """A backup put into what is here: the data as it would be, what to tell of it, and which photos to
    take from the file. What differs stays as it is here, unless `theirs`.

    `people` are users in the file by who they are here, and `users` the ones who are here. `in_use` are
    the settings here with those that were never chosen.
    """
    new, given = deepcopy(data), deepcopy(given)
    if empty := is_empty(data):
        new["bars"] = {}
        # Who may only look, and the phones, are of this home and not in the file.
        new["settings"] = {key: value for key, value in data["settings"].items() if key in (access.SETTING, phones.SETTING)}
    # The guest pages that are on showed the home as it was, and an admin has to let guests in from outside
    # again (SPEC §7b).
    new["guest_pages"] = {}
    new["settings"].pop(access.GUEST_REMOTE, None)
    _as_people_here(given, people or {})
    places, other_sensors = _places(new, given, theirs)

    # A drink is on the Want to make list once.
    wanted = {one["drink_id"]: one["id"] for one in new["wants"].values() if one["drink_id"]}
    again = {one["id"]: wanted[one["drink_id"]] for one in given["wants"].values() if wanted.get(one["drink_id"], one["id"]) != one["id"]}
    given["wants"] = {key: one for key, one in given["wants"].items() if key not in again}
    for pour in given["pours"].values():
        pour["want_id"] = again.get(pour["want_id"], pour["want_id"])

    # A photo that is neither in the file nor here can't come along.
    usable, missing, wants_photo = photo_ids | set(new["photos"]), set(), set()
    names = Names(given, language)
    said: dict[str, dict[str, Record]] = {
        how: {sort: {"count": 0, "names": []} for sort in dict.fromkeys(SORTS.values())} for how in ("new", "here", "differs")
    }

    def tell(how: str, collection: str, record: Record) -> None:
        if (sort := SORTS.get(collection)) is None:
            return
        told = said[how][sort]
        told["count"] += 1
        if how != "here" and len(told["names"]) < NAMED and (name := _name(names, collection, record)):
            told["names"].append(name)

    said["here"]["wants"]["count"] += len(again)
    for collection in filed.RECORDS:
        kept = new[collection]
        for record_id, record in given[collection].items():
            if "photo_ids" in record:
                gone = {one for one in record["photo_ids"] if one not in usable}
                record["photo_ids"] = [one for one in record["photo_ids"] if one not in gone]
            else:
                gone = set()
            if set(record) == {"id", "photo_ids"} and not record["photo_ids"]:
                missing |= gone if record_id not in kept else set()
                continue  # what was changed on something built in was only its photos, which aren't there
            if (ours := kept.get(record_id)) is None:
                tell("new", collection, record)
                kept[record_id] = record
            else:
                as_theirs = _with_theirs(ours, record)
                if _same(ours, as_theirs):
                    tell("here", collection, record)
                    continue
                tell("differs", collection, record)
                if not theirs or as_theirs.get("drink_id") != ours.get("drink_id") and collection == "versions":
                    continue
                kept[record_id] = as_theirs
            missing |= gone
            wants_photo |= {one for one in kept[record_id].get("photo_ids") or () if one not in new["photos"]}
    _kinds(new)

    marked = 0
    for one, ids in given["favourites"].items():
        mine = new["favourites"].get(one, [])
        more = [version_id for version_id in ids if version_id not in mine]
        marked += len(more)
        if more:
            new["favourites"][one] = [*mine, *more]

    settings, ours_settings = given["settings"], new["settings"]
    chosen = [key for key in CHOICES if key in settings and settings[key] != (in_use or ours_settings).get(key)]
    if theirs or empty:  # the sensors of the places went with the places
        ours_settings |= {key: settings[key] for key in (CHOICES if empty else chosen) if key in settings}
    can_be = {one["id"]: one["name"] for one in users or () if not one["admin"]}
    limited = list(ours_settings.get(access.SETTING) or ())
    more_limited = [one for one in dict.fromkeys(settings["read_only_users"]) if one in can_be and one not in limited]
    if more_limited:
        ours_settings[access.SETTING] = [*limited, *more_limited]

    report = {
        "empty": empty,
        **said,
        "places": places,
        "favourites": marked,
        "settings": [] if empty else [*chosen, *(["thermometers"] if other_sensors else [])],
        "read_only": [can_be[one] for one in more_limited],
        "photos": {"new": len(wants_photo), "missing": len(missing)},
    }
    return new, report, wants_photo


def _name(names: Names, collection: str, record: Record) -> str | None:
    """What to call something in the list of what is new or differs."""
    if collection == "items":
        return names.item(record)
    if collection == "versions":
        return f"{names.drink(record['drink_id'])}: {record['name']}"
    if collection == "ingredient_overrides":
        return names.ingredient(record["id"])
    if collection == "drink_overrides":
        return names.drink(record["id"])
    if collection == "version_overrides":
        version = catalog.VERSIONS[record["id"]]
        return f"{names.drink(version['drink_id'])}: {names.version(version)}"
    if collection == "wants":
        return record["text"] or names.drink(record["drink_id"])
    if collection == "batches":
        return names.drink(record["drink_id"]) if record["drink_id"] else (record["gone"] or {}).get("drink")
    if collection == "evenings":
        return record["name"] or record["started_at"][:10]
    if collection == "plans":
        return record["name"] or record["starts_at"][:10]
    if collection == "blind_tests":
        return record["name"] or record["revealed_at"][:10]
    return record.get("name")


# --- A recipe -----------------------------------------------------------------------------

_OUR_IDS = re.compile(r"^[0-9a-f]{32}\Z")


def _id_for(one: str, there: dict[str, Record]) -> str:
    """The id it has in the file, so that it is known when it comes again; unless it is taken, or could
    be that of something built in later."""
    return one if _OUR_IDS.match(one) and one not in there else uuid4().hex


def add_recipe(data: Data, given: Record, user_id: str | None) -> tuple[Data, Record]:
    """A shared recipe put into what is here: the data as it would be, and what to tell of it."""
    new, given = deepcopy(data), deepcopy(given)

    # The ingredients: one that is here by its id, or by its name and place in the tree, is used.
    is_here: dict[str, str] = {}
    added = []
    waiting = {one["id"]: one for one in given["ingredients"]}
    while waiting:
        one = next(one for one in waiting.values() if one["parent_id"] not in waiting)
        del waiting[one["id"]]
        above = is_here.get(one["parent_id"], one["parent_id"])
        own = new["ingredients"]
        same = one["id"] if one["id"] in own else next(
            (
                other["id"]
                for other in own.values()
                if other["name"].strip().casefold() == one["name"].strip().casefold()
                and (other["parent_id"], other["kind"]) == (above, one["kind"])
            ),
            None,
        )
        if same is None:
            of_the_home = {key: deepcopy(bars.INGREDIENT_DEFAULTS[key]) for key in bars.INGREDIENT_OF_THE_HOME}
            made = records.new({**{k: v for k, v in one.items() if k != "id"}, "parent_id": above, **of_the_home}, user_id)
            made["id"] = same = _id_for(one["id"], own)
            own[same] = made
            added.append(one["name"])
        is_here[one["id"]] = same

    def as_here(line: Record) -> Record:
        return {**line, "ingredient_id": is_here.get(line["ingredient_id"], line["ingredient_id"])}

    drink = given["drink"]
    known = {**catalog.DRINKS, **new["drinks"]}
    alike = [one["id"] for one in new["drinks"].values() if one["name"].strip().casefold() == drink["name"].strip().casefold()]
    drink_id = drink["id"] if drink["id"] in known else None
    if drink_id is None and not _OUR_IDS.match(drink["id"]) and alike:
        drink_id = alike[0]  # a drink that is built in where it comes from, and was imported before
    drink_is_new = drink_id is None
    if drink_id is None:
        of_the_home = {"photo_ids": [], "off_menu": False, "house_version_id": None}
        made = records.new({**{k: v for k, v in drink.items() if k != "id"}, **of_the_home}, user_id)
        made["id"] = drink_id = _id_for(drink["id"], new["drinks"])
        new["drinks"][drink_id] = made

    def what(version: Record) -> Any:
        """What makes two versions the same recipe. Words that may have been left out don't."""
        parts = [
            [[line[key] for key in ("ingredient_id", "amount", "unit", "how", "optional")] for line in version[lines]]
            for lines in ("lines", "garnish")
        ]
        return [*parts, *(version[key] for key in ("method", "glass", "glass_text", "ice", "serves"))]

    told = []
    now_is: dict[str, str] = {}
    for version in given["versions"]:
        version = {**version, **{key: [as_here(line) for line in version[key]] for key in ("lines", "garnish")}}
        same = next(
            (
                one["id"]
                for one in recipes.versions_of(new, drink_id)
                if what(one) == what(version) and (one["id"] == version["id"] or one["name"] == version["name"])
            ),
            None,
        )
        if same is None:
            made = records.new({**{k: v for k, v in version.items() if k != "id"}, "drink_id": drink_id, "photo_ids": []}, user_id)
            made["id"] = same = _id_for(version["id"], new["versions"])
            new["versions"][same] = made
            told.append({"name": version["name"], "new": True})
        else:
            told.append({"name": version["name"], "new": False})
        now_is[version["id"]] = same
    for version_id in now_is.values():
        if (made := new["versions"].get(version_id)) and version_id not in data["versions"]:
            made["based_on"] = now_is.get(made["based_on"])

    first = given["versions"][0]
    report = {
        "drink": drink["name"],
        "drink_id": drink_id if not drink_is_new else None,
        "new_drink": drink_is_new,
        "same_name": bool(alike) and drink_is_new,
        "versions": told,
        "ingredients": added,
        "source": first["source"],
        "notes": first["notes"],
        "rating": given["rating"],
    }
    return new, {**report, "opens": {"drink_id": drink_id, "version_id": now_is[first["id"]]}}


# --- Reading what was sent (in the executor) --------------------------------------------------


@dataclass(eq=False)
class Look:
    """A file that was looked at, until it is imported or forgotten."""

    user_id: str
    kind: str
    about: Record  # when it was made, and by which version
    language: str
    data: Data = field(default_factory=dict)
    people: dict[str, str] = field(default_factory=dict)
    recipe: Record = field(default_factory=dict)
    file: IO[bytes] | None = None  # the zip, for its photos
    photo_ids: frozenset[str] = frozenset()
    report: Record = field(default_factory=dict)
    forget: Callable[[], None] = lambda: None

    def close(self) -> None:
        self.forget()
        if self.file is not None:
            self.file.close()


def _json(text: bytes) -> Any:
    def no(_value: str) -> None:
        raise ValueError

    try:
        return json.loads(text.decode("utf-8-sig"), parse_constant=no)
    except (ValueError, RecursionError) as err:
        raise SwizzleError("import_not_ours") from err


def read(file: IO[bytes], user_id: str, language: str) -> Look:
    """Read a file in full and check it. The zip stays open for its photos."""
    file.seek(0)
    found: set[str] = set()
    is_zip = zipfile.is_zipfile(file)
    file.seek(0)
    if is_zip:
        try:
            with zipfile.ZipFile(file) as packed:
                infos = {one.filename: one for one in packed.infolist()}
                if len(infos) > MOST_FILES or sum(one.file_size for one in infos.values()) > LARGEST_UNPACKED:
                    raise SwizzleError("import_too_big")
                if (main := infos.get(JSON_NAME)) is None:
                    raise SwizzleError("import_not_ours")
                if main.file_size > LARGEST_JSON:
                    raise SwizzleError("import_too_big")
                with packed.open(main) as part:
                    text = part.read(LARGEST_JSON + 1)
        except (zipfile.BadZipFile, zlib.error, EOFError, OSError, RuntimeError, NotImplementedError, ValueError) as err:
            raise SwizzleError("import_damaged") from err
        found = set(infos)
    else:
        text = file.read(LARGEST_JSON + 1)
    if len(text) > LARGEST_JSON:
        raise SwizzleError("import_too_big")

    raw = _json(text)
    kind = filed.header(raw)
    about = {key: raw[key] if isinstance(raw.get(key), str) else None for key in ("exported_at", "app_version")}
    look = Look(user_id, kind, about, language)
    if kind == filed.RECIPE:
        look.recipe = filed.recipe(raw)
        return look
    look.data, look.people = filed.backup(raw)
    ids = {
        one for name in filed.RECORDS for record in look.data[name].values() for one in record.get("photo_ids") or ()
    }
    look.photo_ids = frozenset(one for one in ids if PHOTO_NAME.format(one) in found)
    if look.photo_ids:
        look.file = file
    return look


def _unpack(look: Look, wanted: set[str], folder: Any) -> dict[str, Record]:
    """The photos that come along, each checked and made anew as an upload is (SPEC §3). One that can't
    be read is left out."""
    kept: dict[str, Record] = {}
    if look.file is None or not wanted:
        return kept
    with zipfile.ZipFile(look.file) as packed:
        for photo_id in sorted(wanted):
            try:
                with packed.open(PHOTO_NAME.format(photo_id)) as part:
                    kept[photo_id] = photos.keep(part.read(photos.LARGEST + 1), folder)
            except (SwizzleError, KeyError, zipfile.BadZipFile, zlib.error, EOFError, RuntimeError, NotImplementedError):
                continue
            except BaseException:
                photos.remove_files(folder, list(kept.values()))
                raise
    return kept


# --- The look, and acting on it ------------------------------------------------------------------


async def _tell(store: SwizzleData, look: Look, user: User) -> Record:
    """What importing it would do, as things are now."""
    if look.kind == filed.RECIPE:
        report = add_recipe(store.data, look.recipe, user.id)[1]
        del report["opens"]  # only so once it is there
        return report
    users = await access.async_people(store.hass)
    report = merge(store.data, look.data, language=look.language, users=users, photo_ids=look.photo_ids, in_use=store.settings)[1]
    here = {one["id"] for one in users}
    from_there = {one: name for one, name in look.people.items() if one not in here}
    return {
        **report,
        "people": [{"id": one, "name": name} for one, name in sorted(from_there.items(), key=lambda pair: pair[1].casefold())],
        "users": [{"id": one["id"], "name": one["name"]} for one in users],
    }


def _answer(token: str, look: Look) -> Record:
    return {"token": token, "kind": look.kind, **look.about, **look.report}


@callback
def async_keep(store: SwizzleData, look: Look) -> str:
    """Keep a look for a while, one for each user."""
    for token, other in list(store.looks.items()):
        if other.user_id == look.user_id:
            store.looks.pop(token).close()
    token = uuid4().hex

    @callback
    def forget(_now: datetime) -> None:
        look.forget = lambda: None
        if store.looks.pop(token, None) is not None:
            look.close()

    look.forget = async_call_later(store.hass, KEPT_FOR, forget)
    store.looks[token] = look
    return token


async def async_apply(store: SwizzleData, user: User, token: str, theirs: bool, people: dict[str, str]) -> Record:
    """Import what was looked at. When things have changed since, it is looked at again instead."""
    look: Look | None = store.looks.get(token)
    if look is None or look.user_id != user.id:
        raise SwizzleError("import_gone")
    if look.kind == filed.BACKUP:
        access.check_admin(user)
    del store.looks[token]
    look.forget()
    done = False
    unpacked: dict[str, Record] = {}
    folder = photos.directory(store.hass)
    try:
        if look.kind == filed.RECIPE:
            new, report = add_recipe(store.data, look.recipe, user.id)
            opens = report.pop("opens")
            if report != look.report:
                look.report = report
                return {"again": _answer(async_keep(store, look), look)}
            _write(store, new, {}, user.id)
            done = True
            return {"done": opens}

        users = await access.async_people(store.hass)
        ids = {one["id"] for one in users}
        people = {there: here for there, here in people.items() if there in look.people and there not in ids and here in ids}

        def merged(photo_ids: frozenset[str]) -> tuple[Data, Record, set[str]]:
            return merge(
                store.data,
                look.data,
                language=look.language,
                people=people,
                users=users,
                photo_ids=photo_ids,
                theirs=theirs,
                in_use=store.settings,
            )

        wanted = merged(look.photo_ids)[2]
        unpacked = await store.hass.async_add_executor_job(_unpack, look, wanted, folder)
        # From here nothing waits, so nothing can come in between.
        now = await _tell(store, look, user)
        if now != look.report:
            look.report = now
            return {"again": _answer(async_keep(store, look), look)}
        new, last, used = merged(frozenset(unpacked))
        _write(store, new, {one: unpacked[one] for one in used}, user.id)
        done = True
        return {"done": {"photos_missing": last["photos"]["missing"]}}
    finally:
        if not done and unpacked:
            await store.hass.async_add_executor_job(photos.remove_files, folder, list(unpacked.values()))
        if look not in store.looks.values():
            look.close()


@callback
def _write(store: SwizzleData, new: Data, unpacked: dict[str, Record], user_id: str) -> None:
    for photo_id, photo in unpacked.items():
        new["photos"][photo_id] = {**records.new({**photo, "placed": True}, user_id), "id": photo_id}
    for name in empty_data():
        store.data[name] = new[name]
    # An evening that was on there, and was never ended, isn't one that ends now.
    evenings.close(store.data, dt_util.utcnow())
    async_dispatcher_send(store.hass, SIGNAL_REPLACED)
    store.async_changed()


class ImportView(HomeAssistantView):
    """POST a file, as the body. Answers with what importing it would do; `import/apply` does it."""

    url = URL
    name = "api:swizzle:import"
    requires_auth = True

    async def post(self, request: web.Request) -> web.Response:
        hass: HomeAssistant = request.app[KEY_HASS]
        user: User = request[KEY_HASS_USER]
        if (store := store_of(hass)) is None:
            return refuse("not_loaded", HTTPStatus.SERVICE_UNAVAILABLE)
        if access.is_read_only(store.data["settings"], user):
            return refuse("read_only", HTTPStatus.FORBIDDEN)
        # Only an admin has a use for a big one: a recipe is a few kilobytes.
        most = LARGEST if user.is_admin else LARGEST_JSON
        file: IO[bytes] = tempfile.TemporaryFile()  # noqa: SIM115
        look: Look | None = None
        try:
            size = 0
            async for part in request.content.iter_chunked(1024 * 1024):
                size += len(part)
                if size > most:
                    raise SwizzleError("import_too_big")
                await hass.async_add_executor_job(file.write, part)
            language = request.query.get("language") or hass.config.language
            look = await hass.async_add_executor_job(read, file, user.id, language)
            if look.kind == filed.BACKUP:
                access.check_admin(user)
            look.report = await _tell(store, look, user)
            token = async_keep(store, look)
            return self.json(_answer(token, look))
        except SwizzleError as err:
            if look is not None:
                look.file = None
            bad = HTTPStatus.FORBIDDEN if err.key == "admins_only" else HTTPStatus.BAD_REQUEST
            return web.json_response(
                {"message": str(err), "translation_key": err.key, "translation_placeholders": err.placeholders}, status=bad
            )
        finally:
            if look is None or look.file is None:
                await asyncio.shield(hass.async_add_executor_job(file.close))


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the view once per HA run."""
    hass.http.register_view(ImportView())
