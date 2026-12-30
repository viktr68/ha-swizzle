// Names, the ingredient tree, search and groups. Run: npm test.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Bar, Builtin, Item, SwizzleData } from "../src/api.ts";
import * as backendEn from "../src/i18n/backend/en.ts";
import * as backendSv from "../src/i18n/backend/sv.ts";
import { en } from "../src/i18n/en/index.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { register } from "../src/i18n/store.ts";
import { sv } from "../src/i18n/sv/index.ts";
import { ALL, Catalog, fieldsFor, groupItems, isPast, itemName, pickBar, sectionsFor } from "../src/model.ts";

register("en", { areas: en, ...backendEn });
register("sv", { areas: sv, ...backendSv });
beforeEach(() => void setLanguageCode("en"));

const KINDS = Object.keys(en.kind);
const builtin: Builtin = {
  kinds: KINDS,
  ingredients: JSON.parse(readFileSync(new URL("../../custom_components/swizzle/data/ingredients.json", import.meta.url), "utf8")),
};
const catalog = () => new Catalog(builtin, [{ id: "own1", name: "Barrel-aged gin", kind: "spirit", parent_id: "gin" }]);
const names = (list: { one: { name: string } }[]) => list.map(({ one }) => one.name);

const bar = (id: string, away = false): Bar => ({ id, name: id, icon: "mdi:home", away, notes: null });
let next = 0;
const item = (values: Partial<Item>): Item => ({
  id: `i${next++}`, bar_id: "a", ingredient_id: "gin", label: null, producer: null, vintage: null, abv: null, status: "have", spares: 0, count: null,
  bought_on: null, opened_on: null, best_before: null, location: null, serve: false, notes: null, ...values,
});
const data = (bars: Bar[], items: Item[] = []): SwizzleData => ({
  bars, items, ingredients: [], settings: { locations: [{ id: "shelf", name: "Shelf" }, { id: "fridge", name: "Fridge" }] }, access: { read_only: false, admin: true },
});

test("every kind has a heading, and every built-in ingredient is in its kind's tree once", () => {
  const all = KINDS.flatMap((kind) => catalog().tree(kind));
  assert.equal(all.length, builtin.ingredients.length + 1);
  assert.equal(new Set(all.map(({ one }) => one.id)).size, all.length);
  assert.ok(all.every(({ one }) => one.name));
});

test("the tree puts what is more specific under what is more general", () => {
  const spirits = catalog().tree("spirit").map(({ one, depth }) => [one.id, depth]);
  const at = spirits.findIndex(([id]) => id === "scotch");
  assert.deepEqual(spirits.slice(at, at + 2), [["scotch", 1], ["blended_scotch", 2]]);
  assert.deepEqual(catalog().above("islay_scotch"), ["Whiskey", "Scotch"]);
  assert.deepEqual(catalog().above("own1"), ["Gin"]);
});

test("search finds words in any order, without accents, the closest first", () => {
  const c = catalog();
  assert.equal(names(c.search("gin"))[0], "Gin");
  assert.ok(names(c.search("gin")).includes("Barrel-aged gin"));
  assert.ok(!names(c.search("gin")).includes("Aged rum"));
  assert.ok(names(c.search("gin")).indexOf("London dry gin") < names(c.search("gin")).indexOf("Ginger ale"));
  assert.deepEqual(names(c.search("creme violette")), ["Crème de violette"]);
  assert.deepEqual(names(c.search("dry london")), ["London dry gin"]);
  assert.deepEqual(c.search("  "), []);
  assert.deepEqual(c.search("xyzzy"), []);
});

test("a well-known name on the bottle finds what it is", () => {
  const found = (typed: string) => catalog().search(typed).map(({ one, alias }) => [one.id, alias]);
  assert.deepEqual(found("angost"), [["aromatic_bitters", "Angostura"]]);
  assert.deepEqual(found("gordons"), [["london_dry_gin", "Gordon's"]]);
  assert.deepEqual(found("pimms"), [["pimms", undefined]]);
});

test("in Swedish, both the Swedish and the English name find it", () => {
  setLanguageCode("sv");
  const c = catalog();
  assert.equal(names(c.search("rågwhiskey"))[0], "Rågwhiskey");
  assert.equal(names(c.search("ragwhiskey"))[0], "Rågwhiskey");
  assert.equal(names(c.search("rye"))[0], "Rågwhiskey");
  assert.equal(c.name("own1"), "Barrel-aged gin");
});

test("an item is called what its label says, else what it is", () => {
  const c = catalog();
  assert.equal(itemName(item({ label: "Absolut" }), c), "Absolut");
  assert.equal(itemName(item({}), c), "Gin");
  assert.equal(itemName(item({ ingredient_id: "rioja", vintage: 2019 }), c), "Rioja 2019");
});

test("the remembered bar holds while it exists; everything needs more than one bar in use", () => {
  const two = data([bar("a"), bar("b"), bar("c", true)]);
  assert.equal(pickBar(two, "b"), "b");
  assert.equal(pickBar(two, "c"), "c");
  assert.equal(pickBar(two, "gone"), "a");
  assert.equal(pickBar(two, null), "a");
  assert.equal(pickBar(two, ALL), ALL);
  assert.equal(pickBar(data([bar("a", true), bar("b")]), ALL), "b");
});

test("with one bar in use nothing says which bar; with more, shared things are apart", () => {
  const items = [item({ bar_id: "a" }), item({ bar_id: "b" }), item({ bar_id: null })];
  const one = sectionsFor(data([bar("a"), bar("b", true)], items), "a");
  assert.deepEqual(one.map((s) => [s.bar, s.items.length]), [[undefined, 2]]);
  const two = data([bar("a"), bar("b"), bar("c", true)], [...items, item({ bar_id: "c" })]);
  assert.deepEqual(sectionsFor(two, "a").map((s) => [s.bar, s.items.length]), [[undefined, 1], [null, 1]]);
  assert.deepEqual(sectionsFor(two, "c").map((s) => s.items.length), [1]);
  // A bar put away is not part of everything.
  assert.deepEqual(sectionsFor(two, ALL).map((s) => s.bar && s.bar.id), ["a", "b", null]);
});

test("groups follow the order of the kinds or the places, and leave none out", () => {
  const items = [
    item({ ingredient_id: "lime", location: "fridge" }),
    item({ ingredient_id: "vodka" }),
    item({ ingredient_id: "gin", label: "Zed", location: "shelf" }),
    item({ ingredient_id: "gin", label: "Alpha", location: "shelf" }),
  ];
  const d = data([bar("a")], items);
  const shape = (by: "kind" | "place") => groupItems(items, by, d, catalog()).map((g) => [g.key, g.items.map((i) => itemName(i, catalog()))]);
  assert.deepEqual(shape("kind"), [["spirit", ["Alpha", "Vodka", "Zed"]], ["fresh", ["Limes"]]]);
  assert.deepEqual(shape("place"), [["shelf", ["Alpha", "Zed"]], ["fridge", ["Limes"]], ["", ["Vodka"]]]);
});

test("best before has passed the day after, and never for what is out", () => {
  const on = (day: number) => new Date(2026, 0, day, 23, 30);
  assert.equal(isPast(item({ best_before: "2026-01-09" }), on(9)), false);
  assert.equal(isPast(item({ best_before: "2026-01-09" }), on(10)), true);
  assert.equal(isPast(item({ best_before: "2026-01-09", status: "out" }), on(10)), false);
  assert.equal(isPast(item({}), on(10)), false);
});

test("limes are counted and bottles have spares", () => {
  assert.deepEqual([fieldsFor("fresh").count, fieldsFor("fresh").spares, fieldsFor("fresh").abv], [true, false, false]);
  assert.deepEqual([fieldsFor("spirit").count, fieldsFor("spirit").spares, fieldsFor("wine").vintage], [false, true, true]);
});
