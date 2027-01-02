"""Build a demo Home Assistant with a made-up bar and take Swizzle's screenshots.

    .venv/bin/python tools/demo/make_screenshots.py            # into docs/screenshots
    .venv/bin/python tools/demo/make_screenshots.py --keep     # leave the demo running to look around

Starts a throwaway Home Assistant from the test venv on 127.0.0.1 (in tools/demo/.work, git-ignored), adds
Swizzle from this checkout, fills it with a made-up bar, log, menu and evening, and captures the screens with
headless Chrome. Needs Node 22+ and Google Chrome. Every brand and person in it is invented.
"""

from __future__ import annotations

import argparse
import asyncio
from datetime import date, datetime, timedelta, timezone
import json
from pathlib import Path
import random
import secrets
import shutil
import subprocess
import sys

import aiohttp
from yarl import URL

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
WORK = HERE / ".work"


def d(days: int) -> str:
    return (date.today() + timedelta(days=days)).isoformat()


def bottle(ingredient: str, label: str | None = None, left: int | None = None, size: int = 700, **more) -> dict:
    return {"ingredient_id": ingredient, "label": label, "size_ml": size, "remaining_ml": left, **more}


BAR = [
    bottle("london_dry_gin", "Harbour Light", 430, abv=43, spares=1),
    bottle("bourbon", "Old Ferryman", 380, abv=45),
    bottle("rye_whiskey", "Copper Lantern", 510, abv=50),
    bottle("white_rum", "Isla Clara", 260),
    bottle("aged_rum", "Isla Clara 8", 600),
    bottle("blanco_tequila", "Dos Caminos", 90, status="low"),
    bottle("mezcal", "Humo Viejo", 540),
    bottle("vodka", "Nordhavn", 650),
    bottle("campari", None, 480),
    bottle("aperol", None, 310),
    bottle("sweet_vermouth", "Torre Bianca Rosso", 420, 750, opened_on=d(-20)),
    bottle("dry_vermouth", "Torre Bianca Dry", 300, 750, opened_on=d(-64)),
    bottle("triple_sec", None, 350),
    bottle("maraschino_liqueur", None, 410),
    bottle("coffee_liqueur", None, 290),
    bottle("elderflower_liqueur", None, 330),
    bottle("green_chartreuse", None, None, status="out"),
    *({"ingredient_id": one} for one in ("aromatic_bitters", "orange_bitters", "simple_syrup", "honey_syrup", "orgeat", "cocktail_cherry", "salt", "sugar", "olive")),
    *({"ingredient_id": one, "count": n} for one, n in (("lime", 6), ("lemon", 4), ("orange", 2))),
    {"ingredient_id": "egg", "count": 8, "best_before": d(2)},
    {"ingredient_id": "mint", "opened_on": d(-3)},
    {"ingredient_id": "tonic_water", "spares": 5}, {"ingredient_id": "soda_water", "spares": 3}, {"ingredient_id": "ginger_beer", "spares": 2},
    {"ingredient_id": "ice"}, {"ingredient_id": "espresso"},
    {"ingredient_id": "pilsner", "label": "Kanaal Pils", "producer": "Brouwerij De Brug", "serve": True, "spares": 6, "abv": 4.8},
    {"ingredient_id": "ipa", "label": "Loose Anchor", "producer": "Brouwerij De Brug", "serve": True, "spares": 3, "abv": 6.2},
    {"ingredient_id": "prosecco", "label": "Ca' dei Venti", "serve": True, "spares": 1, "size_ml": 750, "abv": 11},
    {"ingredient_id": "red_wine", "label": "Colle Rosso", "serve": True, "size_ml": 750, "abv": 13.5},
]
# version, days ago, how many, stars, notes
LOG = [
    ("negroni", 1, 2, 4.5, "With the big ice cubes."), ("daiquiri", 3, 1, 5, None), ("old_fashioned", 4, 1, 4.5, None), ("margarita", 8, 2, 4, None),
    ("whiskey_sour", 11, 2, 4.5, "Dry shake first. Worth it."), ("gin_and_tonic", 13, 3, 4, None), ("boulevardier", 17, 1, 5, None),
    ("espresso_martini", 20, 2, 4, None), ("negroni", 24, 2, 4.5, None), ("mojito", 30, 4, 3.5, None), ("manhattan", 37, 1, 4.5, None),
    ("daiquiri", 41, 2, 4.5, None), ("moscow_mule", 48, 3, 3.5, None), ("bees_knees", 55, 2, 4, None), ("aperol_spritz", 66, 4, 4, None),
    ("negroni", 72, 1, 4, None), ("old_fashioned", 80, 2, 5, None), ("martinez", 95, 1, 4, None), ("penicillin", 110, 1, 3.5, None),
    ("whiskey_sour", 126, 2, 4, None), ("gin_and_tonic", 140, 4, 4, None), ("margarita", 155, 3, 4.5, None), ("daiquiri", 171, 2, 5, None),
]
MENU = ["negroni", "daiquiri", "whiskey_sour", "aperol_spritz", "espresso_martini", "gin_and_tonic", "moscow_mule"]


class HA:
    """A signed-in websocket and REST client for the demo instance."""

    def __init__(self, base: str, auth: dict) -> None:
        self.base, self.auth, self.n = base, auth, 0

    async def __aenter__(self) -> HA:
        self.s = aiohttp.ClientSession()
        r = await self.s.post(self.base + "/auth/token", data={"grant_type": "refresh_token", "refresh_token": self.auth["refresh_token"], "client_id": self.base + "/"})
        self.h = {"Authorization": "Bearer " + (await r.json())["access_token"]}
        self.ws = await self.s.ws_connect(self.base + "/api/websocket", max_msg_size=0)
        await self.ws.receive_json()
        await self.ws.send_json({"type": "auth", "access_token": self.h["Authorization"][7:]})
        await self.ws.receive_json()
        return self

    async def __aexit__(self, *_: object) -> None:
        await self.ws.close()
        await self.s.close()

    async def call(self, type_: str, **kw):
        self.n += 1
        await self.ws.send_json({"id": self.n, "type": type_, **kw})
        while True:
            m = await self.ws.receive_json()
            if m.get("id") == self.n and m["type"] == "result":
                if not m["success"]:
                    raise RuntimeError(f"{type_} {kw}: {m['error']}")
                return m["result"]

    async def guest_link(self, bar: str) -> str:
        """The address guests get by QR code, without the host."""
        r = await self.s.get(self.base + "/api/swizzle/guest_link", params={"place": bar}, headers=self.h)
        return URL((await r.json())["link"]).path

    async def post(self, path: str, body: dict):
        r = await self.s.post(self.base + path, json=body, headers=self.h)
        return await r.json()


async def onboard(base: str, language: str) -> dict:
    """Create the demo user (a random password nobody needs) and finish onboarding."""
    cid = base + "/"
    async with aiohttp.ClientSession() as s:
        for _ in range(240):
            try:
                if (await s.get(base + "/api/onboarding")).status == 200:
                    break
            except aiohttp.ClientError:
                pass
            await asyncio.sleep(0.5)
        else:
            raise RuntimeError("Home Assistant did not start; see tools/demo/.work/hass.log")
        r = await s.post(base + "/api/onboarding/users", json={"client_id": cid, "name": "Alex", "username": "alex", "password": secrets.token_urlsafe(18), "language": language})
        r = await s.post(base + "/auth/token", data={"grant_type": "authorization_code", "code": (await r.json())["auth_code"], "client_id": cid})
        auth = await r.json()
        h = {"Authorization": "Bearer " + auth["access_token"]}
        for step, body in (("core_config", {}), ("analytics", {}), ("integration", {"client_id": cid, "redirect_uri": cid})):
            await s.post(base + "/api/onboarding/" + step, json=body, headers=h)
    return auth


async def seed(ha: HA) -> dict:
    random.seed(7)
    try:  # Keep the port from configuration.yaml instead of reverting after five minutes.
        await ha.call("http/config/promote")
    except RuntimeError:
        pass
    flow = await ha.post("/api/config/config_entries/flow", {"handler": "swizzle"})
    if flow.get("type") == "form":
        await ha.post("/api/config/config_entries/flow/" + flow["flow_id"], {})
    for _ in range(40):
        try:
            data = await ha.call("swizzle/data")
            break
        except RuntimeError:
            await asyncio.sleep(0.5)
    bar = data["bars"][0]["id"]
    await ha.call("swizzle/bar/save", bar_id=bar, name="Living room")
    builtin = await ha.call("swizzle/builtin")
    version = {}
    for one in builtin["versions"]:
        version.setdefault(one["drink_id"], one["id"])
    for item in BAR:
        await ha.call("swizzle/item/save", bar_id=bar, **{key: value for key, value in item.items() if value is not None})

    negroni = next(one for one in builtin["versions"] if one["id"] == version["negroni"])
    amounts = {"gin": 35, "campari": 25, "sweet_vermouth": 25}
    own = {key: negroni[key] for key in ("method", "glass", "ice", "garnish")} | {
        "name": "Alex's, drier", "notes": "A little more gin, and a dash of orange bitters.",
        "lines": [*({"ingredient_id": i, "amount": n, "unit": "ml"} for i, n in amounts.items()), {"ingredient_id": "orange_bitters", "amount": 1, "unit": "dash"}],
    }
    await ha.call("swizzle/version/add", drink_id="negroni", based_on=version["negroni"], **own)

    now = datetime.now(timezone.utc)
    for drink, ago, servings, stars, notes in LOG:
        when = (now - timedelta(days=ago)).replace(hour=19, minute=random.choice([5, 20, 40, 55]))
        values = {"version_id": version[drink], "bar_id": bar, "made_on": when.isoformat(), "servings": servings, "rating": stars}
        await ha.call("swizzle/pour/log", **values, **({"notes": notes} if notes else {}))
    for drink in ("negroni", "daiquiri", "whiskey_sour"):
        await ha.call("swizzle/version/favourite", version_id=version[drink], on=True)
    await ha.call("swizzle/want/add", drink_id="last_word")
    await ha.call("swizzle/collection/save", name="Friday favorites", drink_ids=["negroni", "daiquiri", "old_fashioned", "margarita"])
    data = await ha.call("swizzle/data")
    served = {one["label"]: one["id"] for one in data["items"] if one["serve"]}
    entries = [*({"version_id": version[one]} for one in MENU), *({"item_id": served[one]} for one in ("Kanaal Pils", "Ca' dei Venti"))]
    menu = await ha.call("swizzle/menu/save", name="Friday night", entries=entries)
    saturday = (now + timedelta(days=(5 - now.weekday()) % 7 or 7)).astimezone().replace(hour=19, minute=0, second=0, microsecond=0)
    plan = await ha.call("swizzle/plan/save", name="Dinner with the neighbors", bar_id=bar, starts_at=saturday.isoformat(), guests=6,
                         entries=[{"version_id": version[one]} for one in ("negroni", "whiskey_sour", "aperol_spritz")])
    return {"bar": bar, "menu": menu["id"], "plan": plan["id"], "version": version}


async def more(ha: HA, ids: dict) -> None:
    """What the newer cards show. Comes after the first screens, so that it changes nothing there."""
    freezer = (await ha.call("swizzle/locations/save", locations=[{"name": "Freezer"}]))[0]["id"]
    make = {"bar_id": ids["bar"], "served": "straight", "water": 0.2, "location": freezer}
    await ha.call("swizzle/batch/make", version_id=ids["version"]["negroni"], drinks=4, **make)
    await ha.call("swizzle/batch/make", version_id=ids["version"]["boulevardier"], drinks=3, **make)
    for one in ("paper_plane", "jungle_bird", "naked_and_famous", "clover_club"):
        await ha.call("swizzle/want/add", drink_id=one)


async def dashboard(ha: HA, ids: dict) -> None:
    """A dashboard with two pages: six of the cards, and the newer ones."""
    columns = [
        [{"type": "custom:swizzle-tonight-card", "rows": 8}],
        [{"type": "custom:swizzle-drink-card", "drink": "whiskey_sour"}],
        [{"type": "custom:swizzle-menu-card", "menu": ids["menu"]}],
        [{"type": "custom:swizzle-evening-card"}, {"type": "custom:swizzle-bar-card"}, {"type": "custom:swizzle-first-card"}],
    ]
    newer = [
        [{"type": "custom:swizzle-drink-card", "drink": "jungle_bird"}],
        [{"type": "custom:swizzle-next-card", "rows": 5}, {"type": "custom:swizzle-freezer-card"}],
        [{"type": "custom:swizzle-want-card", "rows": 5}],
        [{"type": "custom:swizzle-last-card", "rows": 5}],
    ]
    views = [
        {"title": title, "path": path, "type": "sections", "max_columns": 4,
         "sections": [{"type": "grid", "cards": [c | {"grid_options": {"columns": "full"}} for c in col]} for col in cols]}
        for title, path, cols in (("Bar", "bar", columns), ("More", "more", newer))
    ]
    await ha.call("lovelace/dashboards/create", url_path="home-bar", title="Bar", icon="mdi:glass-cocktail", mode="storage", show_in_sidebar=True, require_admin=False)
    await ha.call("lovelace/config/save", url_path="home-bar", config={"views": views})


async def evening_on(ha: HA, ids: dict, guest: str) -> None:
    """An evening that is on, with orders sent from two guests' phones. Comes last: it changes most screens."""
    now = datetime.now(timezone.utc)
    await ha.call("swizzle/evening/save", name="Friday night", bar_id=ids["bar"], menu_id=ids["menu"], started_at=(now - timedelta(minutes=70)).isoformat())
    for drink, ago in (("aperol_spritz", 55), ("daiquiri", 30), ("negroni", 15)):
        await ha.call("swizzle/pour/log", version_id=ids["version"][drink], bar_id=ids["bar"], made_on=(now - timedelta(minutes=ago)).isoformat(), servings=2)
    for name, drink in (("Robin", "whiskey_sour"), ("Sam", "espresso_martini")):
        r = await ha.s.post(ha.base + guest.rstrip("/") + "/send", json={"order": ids["version"][drink], "name": name}, headers={"X-Guest": secrets.token_hex(16)})
        r.raise_for_status()
    config = await ha.call("lovelace/config", url_path="home-bar")
    card = {"type": "custom:swizzle-evening-card", "grid_options": {"columns": "full"}}
    config["views"].append({"title": "The evening", "path": "evening", "type": "sections", "subview": True, "sections": [{"type": "grid", "cards": [card]}]})
    await ha.call("lovelace/config/save", url_path="home-bar", config=config)


def shoot(base: str, out: Path, shots: list[dict], language: str) -> None:
    (WORK / "shots.json").write_text(json.dumps(shots))
    subprocess.run(["node", str(HERE / "shoot.mjs"), base, str(WORK / "auth.json"), str(out), str(WORK / "shots.json"), str(WORK), language], check=True)


async def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--out", type=Path, default=REPO / "docs" / "screenshots")
    parser.add_argument("--port", type=int, default=8126)
    parser.add_argument("--language", default="en", help="show the demo in this language, to check a translation")
    parser.add_argument("--keep", action="store_true", help="leave the demo running afterwards (Ctrl+C stops it)")
    args = parser.parse_args()
    base = f"http://127.0.0.1:{args.port}"

    shutil.rmtree(WORK, ignore_errors=True)
    config = WORK / "config"
    (config / "custom_components").mkdir(parents=True)
    (config / "custom_components" / "swizzle").symlink_to(REPO / "custom_components" / "swizzle")
    (config / "configuration.yaml").write_text((HERE / "configuration.yaml").read_text().replace("__PORT__", str(args.port)))
    args.out.mkdir(parents=True, exist_ok=True)
    with (WORK / "hass.log").open("w") as log:
        hass = subprocess.Popen([sys.executable, str(HERE / "start.py"), "-c", str(config), "--skip-pip"], stdout=log, stderr=log)
    try:
        auth = await onboard(base, args.language)
        (WORK / "auth.json").write_text(json.dumps(auth))
        async with HA(base, auth) as ha:
            ids = await seed(ha)
            await dashboard(ha, ids)
            await ha.call("swizzle/guest_page/start", options={"bar_id": ids["bar"], "menu_id": ids["menu"], "orders": True})
            guest = await ha.guest_link(ids["bar"])
        shots = [
            {"name": "tonight", "path": "/swizzle"},
            {"name": "drink", "path": "/swizzle/drinks/drink/negroni"},
            {"name": "make", "path": f"/swizzle/drinks/make/{ids['version']['daiquiri']}"},
            {"name": "drinks", "path": "/swizzle/drinks"},
            {"name": "bar", "path": "/swizzle/bar"},
            {"name": "evening", "path": f"/swizzle/menus/plan/{ids['plan']}"},
            {"name": "stats", "path": "/swizzle/log/stats"},
            {"name": "guests", "path": guest},
            {"name": "cards", "path": "/home-bar/bar", "width": 1440, "height": 860, "wait": 8000},
        ]
        shoot(base, args.out, shots, args.language)
        async with HA(base, auth) as ha:
            await more(ha, ids)
        shoot(base, args.out, [
            {"name": "homemade", "path": "/swizzle/bar/ingredient/ginger_syrup"},
            {"name": "howto", "path": "/swizzle/drinks/howto/layering"},
            {"name": "cards-more", "path": "/home-bar/more", "width": 1440, "height": 860, "wait": 8000},
        ], args.language)
        async with HA(base, auth) as ha:
            await evening_on(ha, ids, guest)
        shoot(base, args.out, [
            {"name": "orders", "path": "/home-bar/evening", "wait": 8000},
            {"name": "cards-dark", "path": "/home-bar/bar", "width": 1440, "height": 860, "wait": 8000, "dark": True},
        ], args.language)
        if args.keep:
            print(f"The demo runs on {base}; Ctrl+C stops it.")
            hass.wait()
    except KeyboardInterrupt:
        pass
    finally:
        hass.terminate()
        hass.wait(30)


if __name__ == "__main__":
    asyncio.run(main())
