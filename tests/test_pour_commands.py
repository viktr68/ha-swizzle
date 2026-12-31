"""The log, amounts, favourites and photos through the panel's commands, and who may do what (SPEC §10)."""

from __future__ import annotations

from io import BytesIO
from pathlib import Path
from typing import Any

from aiohttp import FormData
from PIL import Image
import pytest
from pytest_homeassistant_custom_component.common import async_capture_events, async_fire_time_changed

from homeassistant.components.http.auth import async_sign_path
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.swizzle import catalog, photos
from custom_components.swizzle.const import EVENT_POUR_LOGGED

type Send = Any


@pytest.fixture(autouse=True)
def photo_folder(hass: HomeAssistant, tmp_path: Path) -> Path:
    """Photos of a test never land in the shared test config folder."""
    hass.config.config_dir = str(tmp_path)
    return tmp_path / "swizzle" / "photos"


@pytest.fixture
def store(loaded_entry) -> Any:
    return loaded_entry.runtime_data.store


def _sender(client) -> Send:
    async def send(command: str, **values: Any) -> dict[str, Any]:
        await client.send_json_auto_id({"type": f"swizzle/{command}", **values})
        return await client.receive_json()

    return send


@pytest.fixture
async def admin(hass: HomeAssistant, hass_ws_client, loaded_entry) -> Send:
    return _sender(await hass_ws_client(hass))


@pytest.fixture
async def guest_token(hass: HomeAssistant, hass_admin_user, store) -> str:
    """Somebody an admin has made read-only."""
    user = await hass.auth.async_create_user("Guest")
    store.data["settings"]["read_only_users"] = [user.id]
    refresh = await hass.auth.async_create_refresh_token(user, "https://example.com/app")
    return hass.auth.async_create_access_token(refresh)


@pytest.fixture
async def guest(hass: HomeAssistant, hass_ws_client, guest_token) -> Send:
    return _sender(await hass_ws_client(hass, guest_token))


async def _ok(reply: Any) -> Any:
    reply = await reply
    assert reply["success"], reply
    return reply["result"]


async def _key(reply: Any) -> str:
    reply = await reply
    assert not reply["success"]
    return reply["error"].get("translation_key") or reply["error"]["code"]


@pytest.fixture
def home(store) -> str:
    return next(iter(store.data["bars"]))


# --- The log -------------------------------------------------------------------


async def test_a_pour_is_logged_and_told_once(hass, admin, store, home, hass_admin_user) -> None:
    told = async_capture_events(hass, EVENT_POUR_LOGGED)
    pour = await _ok(admin("pour/log", bar_id=home, version_id="negroni.classic", rating=4.5, notes=" Good "))
    assert (pour["ratings"], pour["notes"]) == ({hass_admin_user.id: 4.5}, "Good")
    assert [event.data for event in told] == [
        {
            "pour_id": pour["id"], "drink_id": "negroni", "drink": "Negroni", "version_id": "negroni.classic",
            "version": "Classic", "item_id": None, "item": None, "batch_id": None, "serving": None, "servings": 1,
            "bar_id": home, "bar": "Bar", "made_on": pour["made_on"],
            "user_id": hass_admin_user.id, "who": hass_admin_user.name,
        }
    ]
    await _ok(admin("pour/save", pour_id=pour["id"], servings=2))
    beer = await _ok(admin("item/save", bar_id=home, ingredient_id="lager", count=6))
    await _ok(admin("pour/log", bar_id=home, item_id=beer["id"], serving="bottle"))
    assert len(told) == 2 and (told[1].data["item"], told[1].data["drink"]) == ("Lager", None)
    data = await _ok(admin("data"))
    assert len(data["pours"]) == 2
    assert data["people"] == {hass_admin_user.id: hass_admin_user.name}


async def test_a_refused_pour_tells_nobody(hass, admin, home) -> None:
    told = async_capture_events(hass, EVENT_POUR_LOGGED)
    assert await _key(admin("pour/log", bar_id="gone", version_id="negroni.classic")) == "not_found"
    for wrong in ({"rating": 4.2}, {"rating": 6}, {"rating": True}, {"servings": 0}, {"made_on": "2026-12-30T10:00:00"}):
        assert await _key(admin("pour/log", bar_id=home, version_id="negroni.classic", **wrong)) == "invalid_format"
    assert told == []


async def test_a_read_only_user_logs_and_rates_their_own_and_nothing_else(admin, guest, store, home) -> None:
    others = await _ok(admin("pour/log", bar_id=home, version_id="negroni.classic"))
    mine = await _ok(guest("pour/log", bar_id=home, version_id="daiquiri.classic"))
    await _ok(guest("pour/rate", pour_id=mine["id"], rating=4))
    await _ok(guest("pour/save", pour_id=mine["id"], notes="Sharp"))
    await _ok(admin("pour/rate", pour_id=mine["id"], rating=3))
    for command, values in (
        ("pour/rate", {"rating": 1}),
        ("pour/save", {"notes": "Mine now"}),
        ("pour/delete", {}),
    ):
        assert await _key(guest(command, pour_id=others["id"], **values)) == "not_yours"
    assert await _key(guest("photos/set", of="pour", id_of=others["id"], photo_ids=[])) == "not_yours"
    item = await _ok(admin("item/save", bar_id=home, ingredient_id="gin", size_ml=700))
    before = str(store.data)
    for command, values in (
        ("item/amount", {"item_id": item["id"], "remaining_ml": 5}),
        ("ingredient/density", {"ingredient_id": "gin", "density": 1}),
        ("version/favourite", {"version_id": "negroni.classic", "on": True}),
        ("settings/save", {"weights": "oz"}),
        ("photos/set", {"of": "drink", "id_of": "negroni", "photo_ids": []}),
        ("photos/set", {"of": "item", "id_of": item["id"], "photo_ids": []}),
        ("photos/set", {"of": "version", "id_of": "negroni.classic", "photo_ids": []}),
        ("version/add", {"drink_id": "daiquiri", "pour_id": mine["id"], "name": "A", "glass": "coupe",
                         "lines": [{"ingredient_id": "rum", "amount": 60}]}),
    ):
        assert await _key(guest(command, **values)) == "read_only", command
    assert str(store.data) == before
    await _ok(guest("pour/delete", pour_id=mine["id"]))


async def test_favourites_are_seen_by_their_owner_only(hass, hass_ws_client, admin, store) -> None:
    assert await _ok(admin("version/favourite", version_id="negroni.classic", on=True)) == ["negroni.classic"]
    member = await hass.auth.async_create_user("Member")
    refresh = await hass.auth.async_create_refresh_token(member, "https://example.com/app")
    other = _sender(await hass_ws_client(hass, hass.auth.async_create_access_token(refresh)))
    assert (await _ok(admin("data")))["favourites"] == ["negroni.classic"]
    assert (await _ok(other("data")))["favourites"] == []


# --- Amounts and the scale --------------------------------------------------------


async def test_weighing_through_the_panel(admin, home) -> None:
    item = await _ok(admin("item/save", bar_id=home, ingredient_id="vodka", label="North"))
    assert await _key(admin("item/amount", item_id=item["id"], grams=1220, weighed="new")) == "size_missing"
    full = await _ok(admin("item/amount", item_id=item["id"], grams=1220, weighed="new", size_ml=700))
    assert (full["remaining_ml"], full["full_g"]) == (700, 1220)
    data = await _ok(admin("data"))
    assert data["weighing"][item["id"]] == {"density": 0.9481, "empty_g": 556.4}
    assert "bottles" not in data and "photos" not in data
    now = await _ok(admin("item/amount", item_id=item["id"], grams=930))
    assert now["remaining_ml"] == pytest.approx(394.1, abs=0.05)
    # Undo sends back what was there, and since when.
    undone = await _ok(
        admin("item/save", item_id=item["id"], remaining_ml=700, amount_at=full["amount_at"])
    )
    assert (undone["remaining_ml"], undone["amount_at"]) == (700, full["amount_at"])
    assert await _key(admin("item/amount", item_id=item["id"])) == "amount_missing"
    assert await _key(admin("item/amount", item_id=item["id"], grams=1, remaining_ml=1)) == "invalid_format"


async def test_a_scale_in_home_assistant(hass, admin) -> None:
    assert await _key(admin("scale/read")) == "no_scale"
    await _ok(admin("settings/save", scale="sensor.kitchen_scale"))
    assert await _key(admin("scale/read")) == "scale_silent"
    for state, unit, grams in (("873", "g", 873), ("0.873", "kg", 873), ("30.8", "oz", 873.2), ("1.925", "lb", 873.2)):
        hass.states.async_set("sensor.kitchen_scale", state, {"unit_of_measurement": unit})
        assert await _ok(admin("scale/read")) == {"grams": grams}
    for state, unit, key in (("unavailable", "g", "scale_silent"), ("20", "°C", "scale_silent"), ("0", "g", "scale_nothing"), ("-3", "g", "scale_nothing"), ("nan", "g", "scale_nothing")):
        hass.states.async_set("sensor.kitchen_scale", state, {"unit_of_measurement": unit})
        assert await _key(admin("scale/read")) == key, state


async def test_settings_are_saved_one_by_one(admin, store) -> None:
    await _ok(admin("settings/save", glass_ml={"wine": 125}))
    await _ok(admin("settings/save", weights="oz"))
    settings = (await _ok(admin("data")))["settings"]
    assert (settings["units"], settings["weights"], settings["scale"]) == ("ml", "oz", None)
    assert settings["glass_ml"] == {"wine": 125, "fortified": 75, "spirit": 40, "beer": 330, "soft": 250}
    assert await _key(admin("settings/save", scale="light.lamp")) == "invalid_format"


# --- Photos ------------------------------------------------------------------------


def _picture(kind: str = "JPEG", size: tuple[int, int] = (3000, 1500), **save: Any) -> bytes:
    out = BytesIO()
    Image.new("RGBA" if kind == "PNG" else "RGB", size, (200, 30, 30, 0) if kind == "PNG" else (200, 30, 30)).save(out, kind, **save)
    return out.getvalue()


async def _upload(client, content: bytes) -> Any:
    form = FormData()
    form.add_field("file", content, filename="photo.jpg", content_type="image/jpeg")
    return await client.post(photos.URL, data=form)


async def test_a_photo_is_made_smaller_and_says_nothing_of_the_camera(
    hass, hass_client, admin, store, home, photo_folder
) -> None:
    exif = Image.Exif()
    exif[0x010F] = "Secret camera"
    exif[0x0112] = 6  # lying on its side
    client = await hass_client()
    reply = await _upload(client, _picture(exif=exif))
    assert reply.status == 201
    photo = await reply.json()
    assert (photo["width"], photo["height"]) == (1024, 2048)
    files = sorted(photo_folder.iterdir())
    assert len(files) == 2 and not any(b"Secret" in file.read_bytes() for file in files)
    with Image.open(files[0]) as image:
        assert (image.format, dict(image.getexif())) == ("JPEG", {})

    pour = await _ok(admin("pour/log", bar_id=home, version_id="negroni.classic"))
    await _ok(admin("photos/set", of="pour", id_of=pour["id"], photo_ids=[photo["id"]]))
    seen = await client.get(f"{photos.URL}/{photo['id']}/thumb")
    assert (seen.status, seen.headers["Content-Type"], seen.headers["X-Content-Type-Options"]) == (200, "image/jpeg", "nosniff")
    with Image.open(BytesIO(await seen.read())) as image:
        assert max(image.size) == 480
    for wrong in ("nope", f"{photo['id']}/created_by"):
        assert (await client.get(f"{photos.URL}/{wrong}")).status == 404
    # Home Assistant itself refuses an address like this one.
    assert (await client.get(f"{photos.URL}/{photo['id']}/..%2f..%2fconfiguration.yaml")).status == 400


async def test_photos_need_a_login_or_a_signed_path(hass, hass_client, hass_client_no_auth, hass_admin_user, loaded_entry) -> None:
    photo = await (await _upload(await hass_client(), _picture())).json()
    stranger = await hass_client_no_auth()
    path = f"{photos.URL}/{photo['id']}"
    assert (await stranger.get(path)).status == 401
    assert (await _upload(stranger, _picture())).status == 401
    refresh = await hass.auth.async_create_refresh_token(hass_admin_user, "https://example.com/app")
    signed = async_sign_path(hass, path, dt_util.dt.timedelta(minutes=5), refresh_token_id=refresh.id)
    assert (await stranger.get(signed)).status == 200
    assert (await stranger.get(signed.replace(photo["id"], "0" * 32))).status == 401


async def test_only_pictures_of_a_sensible_size_are_kept(hass, hass_client, store, photo_folder, monkeypatch) -> None:
    client = await hass_client()
    svg = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
    for content in (b"", b"hello", svg, _picture()[:500], _picture("GIF", (10, 10)), _picture("BMP", (10, 10))):
        reply = await _upload(client, content)
        assert (reply.status, (await reply.json())["translation_key"]) == (400, "photo_unreadable")
    monkeypatch.setattr(photos, "MOST_PIXELS", 99)
    assert (await (await _upload(client, _picture("PNG", (10, 10)))).json())["translation_key"] == "photo_too_big"
    monkeypatch.setattr(photos, "MOST_PIXELS", 100)
    monkeypatch.setattr(photos, "LARGEST", 20)
    assert (await (await _upload(client, _picture("PNG", (10, 10)))).json())["translation_key"] == "photo_too_big"
    monkeypatch.setattr(photos, "LARGEST", 10_000)
    assert (await _upload(client, _picture("PNG", (10, 10)))).status == 201
    # What could be seen through is white.
    with Image.open(next(photo_folder.glob("*_thumb.jpg"))) as image:
        assert min(image.getpixel((5, 5))) > 250
    assert (await _upload(client, _picture("WEBP", (10, 10)))).status == 201
    assert len(store.data["photos"]) == 2


async def test_photos_nothing_refers_to_go(hass, hass_client, admin, store, home, photo_folder, freezer) -> None:
    client = await hass_client()
    one, two, loose = [(await (await _upload(client, _picture(size=(20, 20)))).json())["id"] for _ in range(3)]
    stray = photo_folder / "not_ours.jpg"
    stray.write_bytes(b"x")
    drink = {"of": "drink", "id_of": "negroni"}
    await _ok(admin("photos/set", **drink, photo_ids=[one, two]))
    assert store.data["drink_overrides"]["negroni"]["photo_ids"] == [one, two]
    await _ok(admin("photos/set", **drink, photo_ids=[two]))
    await hass.async_block_till_done()
    assert set(store.data["photos"]) == {two, loose}
    assert len(list(photo_folder.iterdir())) == 5
    # An upload that was never put anywhere waits a day.
    freezer.tick(25 * 3600)
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert set(store.data["photos"]) == {two}
    # With the pour or the item goes its photo.
    await _ok(admin("photos/set", **drink, photo_ids=[]))
    await hass.async_block_till_done()
    assert store.data["photos"] == {} and "negroni" not in store.data["drink_overrides"]
    assert list(photo_folder.iterdir()) == [stray]


async def test_a_photo_is_put_somewhere_by_who_took_it(hass, hass_client, admin, guest, guest_token, home) -> None:
    mine = await (await _upload(await hass_client(guest_token), _picture(size=(20, 20)))).json()
    pour = await _ok(guest("pour/log", bar_id=home, version_id="negroni.classic"))
    assert await _key(admin("photos/set", of="drink", id_of="negroni", photo_ids=[mine["id"]])) == "not_found"
    await _ok(guest("photos/set", of="pour", id_of=pour["id"], photo_ids=[mine["id"]]))
    # One photo is in one place, so that taking it away there takes it away.
    other = await _ok(guest("pour/log", bar_id=home, version_id="negroni.classic"))
    assert await _key(guest("photos/set", of="pour", id_of=other["id"], photo_ids=[mine["id"]])) == "not_found"
    await _ok(guest("pour/delete", pour_id=pour["id"]))
    assert not (await _ok(admin("data"))).get("photos")


async def test_an_ingredient_of_ones_own_has_photos(hass, hass_client, admin, guest, store, photo_folder) -> None:
    client = await hass_client()
    mine = (await (await _upload(client, _picture(size=(20, 20)))).json())["id"]
    shrub = await _ok(admin("ingredient/save", name="Shrub", kind="syrup"))
    assert shrub["photo_ids"] == []
    here = {"of": "ingredient", "id_of": shrub["id"]}
    assert await _key(guest("photos/set", **here, photo_ids=[])) == "read_only"
    await _ok(admin("photos/set", **here, photo_ids=[mine]))
    # Kept when something else about it changes, and there for everybody.
    await _ok(admin("ingredient/save", ingredient_id=shrub["id"], name="Berry shrub"))
    seen = (await _ok(guest("data")))["ingredients"]
    assert [(one["name"], one["photo_ids"]) for one in seen] == [("Berry shrub", [mine])]
    # A built-in one is read-only (SPEC §4c).
    other = (await (await _upload(client, _picture(size=(20, 20)))).json())["id"]
    assert await _key(admin("photos/set", of="ingredient", id_of="gin", photo_ids=[other])) == "not_found"
    assert "gin" not in store.data["ingredient_overrides"]
    # Gone with the ingredient, the files too.
    await _ok(admin("ingredient/delete", ingredient_id=shrub["id"]))
    await hass.async_block_till_done()
    assert set(store.data["photos"]) == {other} and len(list(photo_folder.iterdir())) == 2


RECIPE = {
    "name": "Ours",
    "lines": [{"ingredient_id": "gin", "amount": 40, "unit": "ml"}],
    "method": "stir",
    "glass": "rocks",
}


async def test_a_version_has_photos_of_its_own(hass, hass_client, admin, store, photo_folder, hass_storage) -> None:
    client = await hass_client()

    async def photo() -> str:
        return (await (await _upload(client, _picture(size=(20, 20)))).json())["id"]

    built_in = {"of": "version", "id_of": "negroni.classic"}
    before = str(catalog.VERSIONS["negroni.classic"])
    of_drink, of_classic, of_ours = [await photo() for _ in range(3)]
    await _ok(admin("photos/set", of="drink", id_of="negroni", photo_ids=[of_drink]))
    await _ok(admin("photos/set", **built_in, photo_ids=[of_classic]))
    ours = await _ok(admin("version/add", drink_id="negroni", based_on="negroni.classic", **RECIPE))
    assert ours["photo_ids"] == []  # not those of the one it is based on
    await _ok(admin("photos/set", of="version", id_of=ours["id"], photo_ids=[of_ours]))
    child = await _ok(admin("version/add", drink_id="negroni", based_on=ours["id"], **RECIPE))
    assert child["photo_ids"] == []

    # Each is where it was put, also after a restart, and the recipe is as it was.
    def kept() -> Any:
        data = hass.config_entries.async_loaded_entries("swizzle")[0].runtime_data.store.data
        return (
            data["drink_overrides"]["negroni"]["photo_ids"],
            data["version_overrides"],
            data["versions"][ours["id"]]["photo_ids"],
        )

    there = ([of_drink], {"negroni.classic": {"id": "negroni.classic", "photo_ids": [of_classic]}}, [of_ours])
    assert kept() == there and str(catalog.VERSIONS["negroni.classic"]) == before
    assert await hass.config_entries.async_reload(hass.config_entries.async_entries("swizzle")[0].entry_id)
    await hass.async_block_till_done()
    assert kept() == there
    assert hass_storage["swizzle.data"]["data"]["version_overrides"] == there[1]
    assert (await _ok(admin("data")))["version_overrides"] == list(there[1].values())
    store = hass.config_entries.async_loaded_entries("swizzle")[0].runtime_data.store
    assert set(store.data["photos"]) == {of_drink, of_classic, of_ours}

    # Changing the recipe leaves its photos; one photo is in one place; 20 are enough.
    await _ok(admin("version/save", version_id=ours["id"], **{**RECIPE, "name": "Ours, drier"}))
    assert store.data["versions"][ours["id"]]["photo_ids"] == [of_ours]
    assert await _key(admin("photos/set", **built_in, photo_ids=[of_classic, of_ours])) == "not_found"
    assert await _key(admin("photos/set", **built_in, photo_ids=[f"p{n}" for n in range(21)])) == "photos_enough"
    assert await _key(admin("photos/set", of="version", id_of="nope", photo_ids=[])) == "not_found"

    # Taken away, or gone with the version: the files go too.
    await _ok(admin("photos/set", **built_in, photo_ids=[]))
    assert store.data["version_overrides"] == {}
    await _ok(admin("version/delete", version_id=ours["id"]))
    await hass.async_block_till_done()
    assert set(store.data["photos"]) == {of_drink} and len(list(photo_folder.iterdir())) == 2


async def test_a_drinks_versions_take_their_photos_along(hass, hass_client, admin, store, photo_folder) -> None:
    """The first version of the user's own drink stands in as its classic for a photo, and is still changed
    and deleted like any other."""
    client = await hass_client()
    drink = await _ok(admin("drink/add", name="Porch", version=RECIPE))
    first = next(iter(store.data["versions"].values()))
    assert (first["drink_id"], first["photo_ids"]) == (drink["id"], [])
    second = await _ok(admin("version/add", drink_id=drink["id"], **{**RECIPE, "name": "Second"}))
    for version in (first, second):
        photo = (await (await _upload(client, _picture(size=(20, 20)))).json())["id"]
        await _ok(admin("photos/set", of="version", id_of=version["id"], photo_ids=[photo]))
    await _ok(admin("version/save", version_id=first["id"], **{**RECIPE, "name": "Changed"}))
    assert store.data["versions"][first["id"]]["name"] == "Changed"
    await _ok(admin("version/delete", version_id=first["id"]))
    await hass.async_block_till_done()
    assert len(store.data["photos"]) == 1
    await _ok(admin("drink/delete", drink_id=drink["id"]))
    await hass.async_block_till_done()
    assert store.data["photos"] == {} and list(photo_folder.iterdir()) == []
