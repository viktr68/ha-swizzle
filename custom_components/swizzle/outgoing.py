"""Files to save: a backup of everything, for admins, and one drink's recipe, for anybody (SPEC §11a)."""

from __future__ import annotations

from collections.abc import Iterator
from datetime import datetime
from http import HTTPStatus
import json
from pathlib import Path
import re
import tempfile
from typing import IO, Any
from urllib.parse import quote
import zipfile

from aiohttp import web

from homeassistant.components.http import KEY_HASS, KEY_HASS_USER, HomeAssistantView
from homeassistant.core import HomeAssistant, callback
from homeassistant.loader import async_get_integration
from homeassistant.util import dt as dt_util

from . import access, bars, catalog, filed, photos, recipes
from .const import COLLECTIONS, DOMAIN, STORAGE_MINOR_VERSION, STORAGE_VERSION
from .messages import SwizzleError, error_body
from .naming import Names
from .records import Data, Record

URL = "/api/swizzle/export"
JSON_NAME = "swizzle.json"
PHOTO_NAME = "photos/{}.jpg"
CHUNK = 256 * 1024

# What isn't in a backup: the photos have files of their own, the guest pages are never told of, what
# Home Assistant's tags are on goes with those tags, what is on its to-do list with that list, and a new
# part of the settings only comes along once filed.py knows it. So whether guests may come in from
# outside never does (SPEC §7b).
_SETTINGS = frozenset(str(key) for key in filed.SETTINGS.schema)


def _head(kind: str, app_version: str, now: datetime) -> Record:
    return {
        "format": filed.FORMAT,
        "kind": kind,
        "version": STORAGE_VERSION,
        "minor_version": STORAGE_MINOR_VERSION,
        "app_version": app_version,
        "exported_at": now.isoformat(timespec="seconds"),
    }


# --- Everything ---------------------------------------------------------------------


def people_in(data: Data) -> set[str]:
    """Every user something in the store is about."""
    found = {one["created_by"] for name in COLLECTIONS for one in data[name].values() if one.get("created_by")}
    found |= {who for test in data["blind_tests"].values() for who in test["scores"]}
    found |= {who for pour in data["pours"].values() for who in (*pour["ratings"], pour["made_by"]) if who}
    return found | set(data["favourites"]) | set(data["settings"].get(access.SETTING) or ())


def backup(data: Data, users: dict[str, str], app_version: str, now: datetime) -> Record:
    """Everything, as it is kept. A blind test that isn't revealed is left out, since the file would
    tell what its numbers are (SPEC §7c)."""
    data = {**data, "blind_tests": {one: test for one, test in data["blind_tests"].items() if test["revealed_at"]}}
    kept = {name: records for name, records in data.items() if name not in ("photos", *filed.OF_THIS_HOME)}
    kept["settings"] = {key: value for key, value in data["settings"].items() if key in _SETTINGS}
    names = {one: users[one] for one in sorted(people_in(data)) if users.get(one)}
    return {**_head(filed.BACKUP, app_version, now), "people": names, "data": kept}


def _without_photos(whole: Record) -> Record:
    """Without the photos, nothing in the file says that there are any."""

    def bare(record: Record) -> Record:
        return {**record, "photo_ids": []} if "photo_ids" in record else record

    data = {
        name: {one: bare(record) for one, record in part.items()} if name in COLLECTIONS else part
        for name, part in whole["data"].items()
    }
    return {**whole, "data": data}


def _zipped(text: bytes, files: list[tuple[str, Path]]) -> IO[bytes]:
    """The zip, in a file that is gone when it is closed. A photo that isn't there is left out."""
    out: IO[bytes] = tempfile.TemporaryFile()  # noqa: SIM115
    try:
        with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as packed:
            packed.writestr(JSON_NAME, text)
            for name, path in files:
                if path.is_file():
                    packed.write(path, name, zipfile.ZIP_STORED)
        out.seek(0)
    except BaseException:
        out.close()
        raise
    return out


# --- One drink ------------------------------------------------------------------------


def _needed(data: Data, lines: Iterator[Record]) -> list[Record]:
    """The household's own ingredients in some lines, each after what is above it."""
    found: dict[str, Record] = {}
    for line in lines:
        for one in reversed(bars.line_up(data, line["ingredient_id"])):
            if (own := data["ingredients"].get(one)) is not None:
                found[one] = own
    keys = ("id", *(key for key in bars.INGREDIENT_DEFAULTS if key not in bars.INGREDIENT_OF_THE_HOME))
    return [{key: one[key] for key in keys} for one in found.values()]


def recipe(
    data: Data, version_id: str, language: str, app_version: str, now: datetime, *,
    every: bool = False, notes: bool = False, source: bool = False, rating: bool = False,
) -> Record:  # fmt: skip
    """One version of a drink, or all of them. Nobody's name, notes or ratings unless asked for."""
    names = Names(data, language)
    chosen = recipes.version(data, version_id)
    drink = recipes.drink(data, chosen["drink_id"])
    versions = recipes.versions_of(data, drink["id"]) if every else [chosen]
    there = {one["id"] for one in versions}

    def bare_line(line: Record) -> Record:
        return {**line, "item_id": None, "note": line["note"] if notes else None}

    def bare(version: Record) -> Record:
        said = version["source"]
        if said and version["id"] in catalog.VERSIONS:
            said = catalog.names_for(language)["sources"][said]
        return {
            **{key: version[key] for key in ("id", *catalog.VERSION_DEFAULTS)},
            "name": names.version(version),
            "based_on": version["based_on"] if version["based_on"] in there else None,
            "source": said if source else None,
            "notes": version["notes"] if notes else None,
            "lines": [bare_line(line) for line in version["lines"]],
            "garnish": [bare_line(line) for line in version["garnish"]],
        }

    found = {
        **_head(filed.RECIPE, app_version, now),
        "drink": {
            **{key: drink[key] for key in ("id", *catalog.DRINK_DEFAULTS) if key not in recipes.OF_THE_HOME},
            "name": names.drink(drink["id"]),
            "riff_of": drink["riff_of"] if drink["riff_of"] in catalog.DRINKS else None,
        },
        "versions": [bare(one) for one in versions],
        "ingredients": _needed(data, (line for one in versions for line in (*one["lines"], *one["garnish"]))),
    }
    stars = [mark for pour in data["pours"].values() if pour["version_id"] in there for mark in pour["ratings"].values()]
    if rating and stars:
        found["rating"] = {"average": round(sum(stars) / len(stars), 2), "count": len(stars)}
    return found


# --- Over HTTP ----------------------------------------------------------------------------


def store_of(hass: HomeAssistant) -> Any:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0].runtime_data.store if entries else None


def refuse(key: str, status: HTTPStatus) -> web.Response:
    return web.json_response(error_body(key), status=status)


def _headers(name: str, sort: str) -> dict[str, str]:
    plain = re.sub(r"[^A-Za-z0-9._ -]+", "_", name)
    return {
        "Content-Type": sort,
        "Content-Disposition": f"attachment; filename=\"{plain}\"; filename*=UTF-8''{quote(name, safe='')}",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
    }


def _bytes(found: Record) -> bytes:
    return json.dumps(found, ensure_ascii=False, indent=1).encode()


class BackupView(HomeAssistantView):
    """GET everything as one file, with the photos or without (`?photos=0`). For admins."""

    url = URL + "/backup"
    name = "api:swizzle:export:backup"
    requires_auth = True

    async def get(self, request: web.Request) -> web.StreamResponse:
        hass = request.app[KEY_HASS]
        if (store := store_of(hass)) is None:
            return refuse("not_loaded", HTTPStatus.SERVICE_UNAVAILABLE)
        try:
            access.check_admin(request[KEY_HASS_USER])
        except SwizzleError as err:
            return refuse(err.key, HTTPStatus.FORBIDDEN)
        users = {one.id: one.name for one in await hass.auth.async_get_users() if one.name}
        app_version = str((await async_get_integration(hass, DOMAIN)).version)
        now = dt_util.now()
        # With what was never chosen too, such as the units: it may be something else where this ends up.
        whole = backup({**store.data, "settings": store.settings}, users, app_version, now)
        name = f"swizzle-backup-{now.date().isoformat()}"
        if request.query.get("photos") == "0":
            return web.Response(body=_bytes(_without_photos(whole)), headers=_headers(f"{name}.json", "application/json"))
        folder = photos.directory(hass)
        files = [(PHOTO_NAME.format(one["id"]), folder / one["file"]) for one in store.data["photos"].values() if one["placed"]]
        # Read here, where nothing changes it meanwhile; packed where it holds nobody up.
        packed = await hass.async_add_executor_job(_zipped, _bytes(whole), files)
        try:
            response = web.StreamResponse(headers=_headers(f"{name}.zip", "application/zip"))
            await response.prepare(request)
            while part := await hass.async_add_executor_job(packed.read, CHUNK):
                await response.write(part)
            await response.write_eof()
        finally:
            await hass.async_add_executor_job(packed.close)
        return response


class RecipeView(HomeAssistantView):
    """GET a version as a file to share. `all`, `notes`, `source` and `rating` are 1 when ticked."""

    url = URL + "/recipe/{version_id}"
    name = "api:swizzle:export:recipe"
    requires_auth = True

    async def get(self, request: web.Request, version_id: str) -> web.StreamResponse:
        hass = request.app[KEY_HASS]
        if (store := store_of(hass)) is None:
            return refuse("not_loaded", HTTPStatus.SERVICE_UNAVAILABLE)
        ticked = {key: request.query.get(key) == "1" for key in ("notes", "source", "rating")}
        language = request.query.get("language") or hass.config.language
        app_version = str((await async_get_integration(hass, DOMAIN)).version)
        try:
            found = recipe(
                store.data, version_id, language, app_version, dt_util.now(), every=request.query.get("all") == "1", **ticked
            )
        except SwizzleError as err:
            return refuse(err.key, HTTPStatus.NOT_FOUND)
        name = re.sub(r'[\\/:*?"<>|\x00-\x1f]+', " ", found["drink"]["name"]).strip(" .") or "drink"
        return web.Response(body=_bytes(found), headers=_headers(f"{name}.swizzle.json", "application/json"))


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the two views once per HA run."""
    hass.http.register_view(BackupView())
    hass.http.register_view(RecipeView())
