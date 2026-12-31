"""The commands for drinks, versions and settings, as the panel sends them."""

from __future__ import annotations

from typing import Any

import pytest

from homeassistant.core import HomeAssistant

from .test_bar_commands import _ok, send  # noqa: F401

LINE = {"ingredient_id": "gin", "amount": 45, "unit": "ml"}
VERSION = {"name": "House", "glass": "coupe", "method": "stir", "ice": "none", "lines": [LINE]}


async def test_a_tweak_is_saved_as_a_version(send, hass_admin_user) -> None:  # noqa: F811
    builtin = await _ok(send("builtin"))
    classic = next(v for v in builtin["versions"] if v["id"] == "negroni.classic")
    lines = [{**line, "amount": 25} for line in classic["lines"]]
    sent = {k: classic[k] for k in ("method", "glass", "ice", "serves", "garnish")}
    made = await _ok(send("version/add", drink_id="negroni", based_on=classic["id"], name=" Shorter ", lines=lines, **sent))
    assert (made["name"], made["lines"][0]["amount"]) == ("Shorter", 25)
    await _ok(send("drink/house", version_id=made["id"]))
    data = await _ok(send("data"))
    assert data["versions"] == [made]
    assert data["drink_overrides"] == [{"id": "negroni", "house_version_id": made["id"]}]
    assert data["people"] == {hass_admin_user.id: hass_admin_user.name}
    await _ok(send("version/save", version_id=made["id"], notes="Good"))
    await _ok(send("version/delete", version_id=made["id"]))
    assert (await _ok(send("data")))["versions"] == []


async def test_a_drink_of_ones_own(send) -> None:  # noqa: F811
    made = await _ok(send("drink/add", name="Porch", aliases=["P"], families=["sour"], version=VERSION))
    assert made["occasions"] == []
    await _ok(send("drink/save", drink_id=made["id"], name="Patio", riff_of="negroni", occasions=["welcome"]))
    data = await _ok(send("data"))
    assert (data["drinks"][0]["name"], data["drinks"][0]["aliases"]) == ("Patio", ["P"])
    assert (data["drinks"][0]["families"], data["drinks"][0]["occasions"]) == (["sour"], ["welcome"])
    for wrong in (["christmas"], ["welcome", "welcome"], ["sour"]):
        reply = await send("drink/save", drink_id=made["id"], occasions=wrong)
        assert reply["error"]["code"] == "invalid_format"
    welcome = await _ok(send("drink/add", name="Door", occasions=["welcome"], version=VERSION))
    assert welcome["occasions"] == ["welcome"]
    several = await _ok(send("drink/save", drink_id=welcome["id"], occasions=["summer", "after_dinner"]))
    assert several["occasions"] == ["summer", "after_dinner"]
    await _ok(send("drink/delete", drink_id=welcome["id"]))
    assert data["versions"][0]["drink_id"] == made["id"]
    await _ok(send("drink/delete", drink_id=made["id"]))
    data = await _ok(send("data"))
    assert data["drinks"] == data["versions"] == []


async def test_where_a_drink_is_from(send) -> None:  # noqa: F811
    made = await _ok(send("drink/add", name="Porch", origins=["SE"], version=VERSION))
    assert made["origins"] == ["SE"]
    assert (await _ok(send("drink/save", drink_id=made["id"], origins=[])))["origins"] == []
    await _ok(send("drink/origins", drink_id="mimosa", origins=["FR"]))
    assert (await _ok(send("data")))["drink_overrides"] == [{"id": "mimosa", "origins": ["FR"]}]
    for wrong in (["fr"], ["150"], ["FR", "FR"], ["FR", "IT", "ES", "PT", "DE", "SE"]):
        assert (await send("drink/origins", drink_id="mimosa", origins=wrong))["error"]["code"] == "invalid_format"


async def test_the_occasions_of_a_built_in_drink(send) -> None:  # noqa: F811
    await _ok(send("drink/occasions", drink_id="negroni", occasions=["winter"]))
    assert (await _ok(send("data")))["drink_overrides"] == [{"id": "negroni", "occasions": ["winter"]}]
    assert not (await send("drink/occasions", drink_id="negroni", occasions=["christmas"]))["success"]
    await _ok(send("drink/occasions", drink_id="negroni", occasions=["before_dinner"]))
    assert (await _ok(send("data")))["drink_overrides"] == []


async def test_hiding_glasses_and_units(send) -> None:  # noqa: F811
    await _ok(send("drink/hide", drink_id="negroni", hidden=True))
    await _ok(send("ingredient/glass", ingredient_id="stout", glass="mug"))
    await _ok(send("settings/save", units="cl"))
    data = await _ok(send("data"))
    assert data["drink_overrides"] == [{"id": "negroni", "hidden": True}]
    assert data["ingredient_overrides"] == [{"id": "stout", "glass": "mug"}]
    assert data["settings"]["units"] == "cl"
    assert data["settings"]["locations"]


@pytest.mark.parametrize(
    "wrong",
    [
        {"method": "wave"},
        {"ice": "dry"},
        {"glass": "bucket"},
        {"serves": 0},
        {"families": ["sour"]},
        {"lines": [{**LINE, "amount": 0}]},
        {"lines": [{**LINE, "amount": True}]},
        {"lines": [{**LINE, "amount": "2"}]},
        {"lines": [{**LINE, "unit": "bucket"}]},
        {"lines": [{**LINE, "how": "throw"}]},
        {"lines": [{"amount": 1}]},
        {"lines": [LINE] * 41},
    ],
)
async def test_wrong_values_are_refused(send, wrong) -> None:  # noqa: F811
    reply = await send("version/add", drink_id="negroni", **{**VERSION, **wrong})
    assert reply["error"]["code"] == "invalid_format"
    assert (await _ok(send("data")))["versions"] == []


async def test_only_makers_of_versions_are_named(hass: HomeAssistant, send, hass_admin_user) -> None:  # noqa: F811
    await hass.auth.async_create_user("Someone else")
    await _ok(send("version/add", drink_id="negroni", **VERSION))
    assert list((await _ok(send("data")))["people"]) == [hass_admin_user.id]
