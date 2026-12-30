"""Photos of drinks, versions, bottles, pours and the user's own ingredients (SPEC §3): checked, made smaller and freed of what the camera
wrote in them, kept in the config folder and served only to who is signed in.
"""

from __future__ import annotations

from datetime import datetime, timedelta
from http import HTTPStatus
from io import BytesIO
from pathlib import Path
from typing import Any
from uuid import uuid4

from aiohttp import web
from PIL import Image, ImageOps, UnidentifiedImageError

from homeassistant.components.http import KEY_HASS, KEY_HASS_USER, HomeAssistantView
from homeassistant.core import HomeAssistant, callback

from . import catalog, records, recipes
from .const import DOMAIN
from .messages import SwizzleError, error_body
from .records import Data, Record

FOLDER = "swizzle/photos"  # in the config folder; never under www/, which needs no login
URL = "/api/swizzle/photos"

FORMATS = ("JPEG", "PNG", "WEBP")
LARGEST = 15 * 1024 * 1024  # bytes
MOST_PIXELS = 60_000_000  # looked up before the picture is unpacked
EDGE = 2048
THUMB_EDGE = 480
QUALITY = 85
UNUSED_FOR = timedelta(days=1)  # how long an upload waits to be put somewhere
# Everything in the store that can have photos.
HOLDERS = ("drinks", "drink_overrides", "versions", "version_overrides", "items", "pours", "evenings", "ingredients")
MOST = 20  # on one drink, version, item, pour, evening or ingredient


def directory(hass: HomeAssistant) -> Path:
    return Path(hass.config.path(FOLDER))


# --- Files (in the executor) --------------------------------------------------


def _small(image: Image.Image, edge: int) -> Image.Image:
    small = image.copy()
    small.thumbnail((edge, edge), Image.Resampling.LANCZOS)
    return small


def keep(content: bytes, folder: Path) -> Record:
    """Save a photo and a small one of it, or say why not. What it is comes from what is in it, not
    from its name."""
    if len(content) > LARGEST:
        raise SwizzleError("photo_too_big")
    try:
        with Image.open(BytesIO(content), formats=FORMATS) as image:
            if image.width * image.height > MOST_PIXELS:
                raise SwizzleError("photo_too_big")
            image.load()
            upright = ImageOps.exif_transpose(image)
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError, Image.DecompressionBombError) as err:
        raise SwizzleError("photo_unreadable") from err
    # What can be seen through becomes white. Only the picture is copied, not what else the file held.
    clear = upright.convert("RGBA")
    picture = Image.new("RGB", clear.size, "white")
    picture.paste(clear, mask=clear.getchannel("A"))

    folder.mkdir(parents=True, exist_ok=True)
    name = uuid4().hex
    record = {"file": f"{name}.jpg", "thumb": f"{name}_thumb.jpg"}
    big = _small(picture, EDGE)
    big.save(folder / record["file"], "JPEG", quality=QUALITY, optimize=True)
    _small(big, THUMB_EDGE).save(folder / record["thumb"], "JPEG", quality=QUALITY, optimize=True)
    return {**record, "width": big.width, "height": big.height}


def remove_files(folder: Path, gone: list[Record]) -> None:
    """Delete the files of photos that are gone, and no other file."""
    for photo in gone:
        for key in ("file", "thumb"):
            (folder / photo[key]).unlink(missing_ok=True)


# --- Which photo is where ------------------------------------------------------


def _holder(data: Data, of: str, record_id: str) -> Record:
    """What has the photos of a drink, a version, an item, a pour, an evening or one of the user's own
    ingredients. Of a built-in drink or version, that is what the user changed on it; a built-in ingredient
    has none (SPEC §4c)."""
    if record_id in {"drink": catalog.DRINKS, "version": catalog.VERSIONS}.get(of, {}):
        return data[f"{of}_overrides"].get(record_id, {})
    return records.get(data[f"{of}s"], record_id)


def put(data: Data, of: str, record_id: str, photo_ids: list[str], user_id: str) -> Record:
    """Which photos something has, in their order. A new one is the caller's own."""
    holder = _holder(data, of, record_id)
    had = holder.get("photo_ids") or []
    if len(photo_ids) > MOST:
        raise SwizzleError("photos_enough")
    for photo_id in photo_ids:
        photo = records.get(data["photos"], photo_id)
        if photo_id not in had and (photo["created_by"] != user_id or photo["placed"]):
            raise SwizzleError("not_found")
    for photo_id in photo_ids:
        data["photos"][photo_id]["placed"] = True
    if of == "drink" and record_id in catalog.DRINKS:
        return recipes.set_photos(data, record_id, photo_ids)
    if of == "version" and record_id in catalog.VERSIONS:
        return recipes.set_version_photos(data, record_id, photo_ids)
    return records.changed(holder, {"photo_ids": photo_ids})


def sweep(data: Data, now: datetime) -> list[Record]:
    """Take out the photos nothing refers to: at once when they were somewhere, else after a day."""
    used = {
        photo_id
        for name in HOLDERS
        for record in data[name].values()
        for photo_id in record.get("photo_ids") or ()
    }
    gone = [
        photo
        for photo in data["photos"].values()
        if photo["id"] not in used
        and (photo["placed"] or datetime.fromisoformat(photo["created_at"]) < now - UNUSED_FOR)
    ]
    for photo in gone:
        del data["photos"][photo["id"]]
    return gone


# --- Over HTTP -------------------------------------------------------------------


def _store(hass: HomeAssistant) -> Any:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0].runtime_data.store if entries else None


def _refuse(key: str, status: HTTPStatus) -> web.Response:
    return web.json_response(error_body(key), status=status)


class UploadView(HomeAssistantView):
    """POST a photo as the form field `file`. It belongs to nothing until `photos/set` puts it somewhere."""

    url = URL
    name = "api:swizzle:photos"
    requires_auth = True

    async def post(self, request: web.Request) -> web.Response:
        hass = request.app[KEY_HASS]
        if (store := _store(hass)) is None:
            return _refuse("not_loaded", HTTPStatus.SERVICE_UNAVAILABLE)
        # A body over Home Assistant's own limit (16 MB) never gets here: that is a 413.
        upload = (await request.post()).get("file")
        if not isinstance(upload, web.FileField):
            return _refuse("photo_unreadable", HTTPStatus.BAD_REQUEST)
        content = await hass.async_add_executor_job(upload.file.read)
        try:
            kept = await hass.async_add_executor_job(keep, content, directory(hass))
        except SwizzleError as err:
            return _refuse(err.key, HTTPStatus.BAD_REQUEST)
        photo = records.new({**kept, "placed": False}, request[KEY_HASS_USER].id)
        store.data["photos"][photo["id"]] = photo
        store.async_changed()
        return self.json({key: photo[key] for key in ("id", "width", "height")}, HTTPStatus.CREATED)


class PhotoView(HomeAssistantView):
    """GET a photo, or the small one at /thumb. Needs a login, or a path signed by someone who has one."""

    url = URL + "/{photo_id}"
    extra_urls = [URL + "/{photo_id}/{size}"]
    name = "api:swizzle:photo"
    requires_auth = True

    async def get(self, request: web.Request, photo_id: str, size: str = "file") -> web.StreamResponse:
        hass = request.app[KEY_HASS]
        store = _store(hass)
        photo = store.data["photos"].get(photo_id) if store else None
        if photo is None or size not in ("file", "thumb"):
            raise web.HTTPNotFound
        # The name of the file is from our own record, never from the address.
        path = directory(hass) / photo[size]
        if not await hass.async_add_executor_job(path.is_file):
            raise web.HTTPNotFound
        # A photo never changes, so the browser may keep it.
        return web.FileResponse(
            path,
            headers={
                "Cache-Control": "private, max-age=31536000, immutable",
                "Content-Type": "image/jpeg",
                "X-Content-Type-Options": "nosniff",
            },
        )


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the two views once per HA run."""
    hass.http.register_view(UploadView())
    hass.http.register_view(PhotoView())
