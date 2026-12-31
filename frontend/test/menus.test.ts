// Menus, what they take for guests, and evenings. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Bar, Evening, Item, Menu, Need, Pour, SwizzleData } from "../src/api.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { dayOf, toField } from "../src/log.ts";
import { entryOf, eveningName, eveningsOf, eveningTime, guestGroups, haveOf, isOn, menuGroups, needText, poursOf, toBuy } from "../src/menus.ts";
import { Catalog } from "../src/model.ts";
import { Readiness } from "../src/readiness.ts";
import { Cookbook } from "../src/recipes.ts";
import { builtin, dataWith } from "./fixtures.ts";

const bar = (id: string, away = false) => ({ id, name: id.toUpperCase(), icon: "mdi:home", away, tools: [] }) as unknown as Bar;
const item = (values: Partial<Item>) => ({ id: "ipa", ingredient_id: "ipa", bar_id: "in", status: "have", label: "Fog", producer: null, vintage: null, spares: 0, count: null, serve: true, off_menu: false, glass: null, photo_ids: [], ...values }) as Item;
const house = (drink: string) => builtin.versions.find((one) => one.drink_id === drink)!.id;
const matches = { bars: { in: { drinks: {}, versions: {}, served: [{ group: "soft", item_id: null, state: "ready", bar_id: null }], bottled: [] }, out: { drinks: {}, versions: {}, served: [], bottled: [] } }, drinks: {}, buy_next: [], out: [] } as unknown as SwizzleData["matches"];

const home = (own: Partial<SwizzleData>) => {
  const data = dataWith({ bars: [bar("in"), bar("out"), bar("gone", true)], matches, ...own });
  const catalog = new Catalog(builtin, [], []);
  const book = new Cookbook(builtin, data, catalog);
  const ready = new Readiness(data, catalog, book);
  // What is ready is matching.py's business.
  ready.version = (id: string) => ({ version: book.version(id)!, match: { state: id === house("negroni") ? "ready" : "short", past: [], buy: [], fetch: [], swaps: [], lines: [], garnish: [] } }) as never;
  return { data, catalog, book, ready };
};
const menu = (...entries: Menu["entries"]): Menu => ({ id: "m", name: "Friday", entries, only_makeable: false, notes: null });

test("a menu is shown drinks first, then what is served as it is, each in the menu's order", () => {
  setLanguageCode("en");
  const at = home({ items: [item({}), item({ id: "red", ingredient_id: "red_wine", label: "Rouge" })] });
  const all = menu(entryOf("ingredient_id", "water"), entryOf("item_id", "red"), entryOf("item_id", "ipa"), entryOf("version_id", house("daiquiri")), entryOf("version_id", house("negroni")));
  const groups = menuGroups(at, all, "in");
  assert.deepEqual(groups.map(({ group, things }) => [group, things.map((one) => one.name)]), [
    ["drink", ["Daiquiri", "Negroni"]], ["beer", ["Fog"]], ["wine", ["Rouge"]], ["soft", ["A glass of water"]],
  ]);
  assert.deepEqual(groups.flatMap(({ things }) => things.map((one) => one.can)), [false, true, true, true, true]);
  assert.equal(menuGroups(at, all, "out").at(-1)!.things[0].can, false); // no water said to be there
});

test("the same bottle at another bar will do, and has to be fetched", () => {
  const there = (some: Item[]) => menuGroups(home({ items: some }), menu(entryOf("item_id", "ipa")), "in")[0].things[0];
  const out = item({ status: "out" });
  assert.equal(there([out]).can, false);
  assert.equal(there([item({ status: "out", spares: 1 })]).can, true);
  const other = there([out, item({ id: "two", bar_id: "out", label: "fog " })]);
  assert.deepEqual([other.can, other.fetch?.id], [true, "out"]);
  assert.equal(there([out, item({ id: "two", bar_id: "gone" })]).can, false); // put away
  assert.equal(there([out, item({ id: "two", bar_id: "out", label: "Mist" })]).can, false);
  assert.equal(there([out, item({ id: "two", bar_id: null })]).fetch, undefined);
});

test("what is off the guest menu is there for the household and not for guests", () => {
  const at = home({ items: [item({ off_menu: true })], drink_overrides: [{ id: "negroni", off_menu: true }] });
  const all = menu(entryOf("version_id", house("negroni")), entryOf("item_id", "ipa"), entryOf("version_id", house("daiquiri")));
  assert.deepEqual(menuGroups(at, all, "in").flatMap(({ things }) => things.map((one) => one.off)), [true, false, true]);
  assert.deepEqual(menuGroups(at, all, "in", true).flatMap(({ things }) => things.map((one) => one.name)), ["Daiquiri"]);
});

const need = (values: Partial<Need>): Need => ({ ingredient_id: "gin", item_id: null, ml: null, units: {}, optional: false, state: null, ...values });

test("what so many drinks take is said in the household's own measure", () => {
  setLanguageCode("en");
  const [ml, oz] = (["ml", "oz"] as const).map((units) => dataWith({ settings: { ...dataWith({}).settings, units } }));
  assert.equal(needText(need({ ml: 480 }), ml), "480 ml");
  assert.equal(needText(need({ ml: 480 }), oz), "16 oz");
  assert.equal(needText(need({ units: { dash: 12, piece: 2 } }), ml), "12 dashes · 2");
  assert.equal(needText(need({ units: { top_up: 6 } }), ml), "top up");
  assert.equal(needText(need({}), ml), "");
});

test("what has to be bought is only what isn't at any bar, once each", () => {
  const fetch = [{ ingredient_id: "gin", item_id: "g", bar_id: "out" }];
  assert.equal(haveOf(null), "there");
  assert.equal(haveOf({ how: "there", past: ["g"] }), "there");
  assert.equal(haveOf({ how: "fetch", fetch, made: null } as never), "elsewhere");
  assert.equal(haveOf({ how: "swap", use: "rum", item_id: null, made: null, fetch: [] }), "there");
  assert.equal(haveOf({ how: "not_enough", item_id: "g", left: 100, buy: "gin" }), "little");
  assert.equal(haveOf({ how: "missing", buy: "gin" }), "buy");
  const some = [need({ state: { how: "missing", buy: "gin" } }), need({ state: { how: "not_enough", item_id: "g", left: 1, buy: "gin" } }), need({ optional: true, state: { how: "missing", buy: "mint" } }), need({})];
  assert.deepEqual(toBuy(some), ["gin"]);
});

test("an evening is on until it is ended or a day has passed, and is called by its date without a name", () => {
  setLanguageCode("en");
  const now = Date.now();
  const ago = (hours: number) => new Date(now - hours * 3600_000).toISOString();
  const evening = (values: Partial<Evening>): Evening => ({ id: "e", name: null, bar_id: "in", menu_id: null, started_at: ago(2), ended_at: null, notes: null, photo_ids: [], created_by: null, gone: null, ...values });
  assert.equal(isOn(evening({})), true);
  assert.equal(isOn(evening({ started_at: ago(25) })), false);
  assert.equal(isOn(evening({ ended_at: ago(1) })), false);
  assert.match(eveningTime(evening({})), /^On since /);
  assert.equal(eveningName(evening({ name: "New Year" })), "New Year");
  assert.match(eveningName(evening({ started_at: "2026-12-30T12:00:00Z" })), /2026/);
  // Past midnight is still the same evening; its second date isn't said.
  const at = (text: string) => new Date(text).toISOString();
  const late = eveningTime(evening({ started_at: at("2026-12-30T19:00"), ended_at: at("2026-12-31T01:30") }));
  assert.equal(late.match(/2026/g)!.length, 1);
  assert.equal(toField(at("2026-12-30T19:00")), "2026-12-30T19:00");
  assert.equal(dayOf(at("2026-12-30T19:00")), "2026-12-30");
  const data = dataWith({ evenings: [evening({ id: "old", started_at: ago(90), ended_at: ago(85) }), evening({ id: "on", started_at: ago(5) }), evening({ id: "new", started_at: ago(4), ended_at: ago(3) })] });
  assert.deepEqual(eveningsOf(data).map((one) => one.id), ["on", "new", "old"]);
  const pours = [{ id: "3", evening_id: "e" }, { id: "2", evening_id: null }, { id: "1", evening_id: "e" }] as Pour[];
  assert.deepEqual(poursOf(evening({}), pours).map((one) => one.id), ["1", "3"]);
});

test("guests don't see what is off the menu, nor what can't be made when the menu says so", () => {
  const at = home({ items: [item({}), item({ id: "red", ingredient_id: "red_wine", label: "Rouge", off_menu: true })] });
  const all = menu(entryOf("version_id", house("daiquiri")), entryOf("item_id", "red"), entryOf("version_id", house("negroni")), entryOf("item_id", "ipa"));
  const names = (one: Menu) => guestGroups(at, one, "in").map(({ things }) => things.map(({ name }) => name));
  assert.deepEqual(names(all), [["Daiquiri", "Negroni"], ["Fog"]]);
  assert.deepEqual(names({ ...all, only_makeable: true }), [["Negroni"], ["Fog"]]);
});

test("a drink in a bottle can be had, whatever became of the spirits", () => {
  const id = house("daiquiri");
  const batch = { id: "b", drink_id: "daiquiri", version_id: id, left: 3 } as unknown as SwizzleData["batches"][number];
  const bottled = [{ batch_id: "b", drink_id: "daiquiri", version_id: id }];
  const at = home({ batches: [batch], matches: { ...matches, bars: { ...matches.bars, in: { ...matches.bars.in, bottled } } } });
  const one = (choice: string) => menuGroups(at, menu(entryOf("version_id", id)), choice)[0].things[0];
  assert.deepEqual([one("in").can, one("in").bottle?.batch.id, one("in").bottle?.bars.map((some) => some.id)], [true, "b", ["in"]]);
  assert.equal(one("all").bottle?.batch.id, "b");
  assert.deepEqual([one("out").can, one("out").bottle], [false, undefined]);
});
