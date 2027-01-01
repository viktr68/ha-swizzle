// Names, the ingredient tree, search and groups. Run: npm test.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { Bar, Item } from "../src/api.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { ALL, Catalog, fieldsFor, groupItems, itemName, nowThere, pickBar, sectionsFor } from "../src/model.ts";
import { builtin, dataWith } from "./fixtures.ts";

beforeEach(() => void setLanguageCode("en"));

const KINDS = builtin.kinds;
const catalog = () => new Catalog(builtin, [{ id: "own1", name: "Barrel-aged gin", kind: "spirit", parent_id: "gin" }]);
const names = (list: { one: { name: string } }[]) => list.map(({ one }) => one.name);

const bar = (id: string, away = false): Bar => ({ id, name: id, icon: "mdi:home", away, notes: null });
let next = 0;
const item = (values: Partial<Item>): Item => ({
  id: `i${next++}`, bar_id: "a", ingredient_id: "gin", label: null, producer: null, vintage: null, abv: null, status: "have", spares: 0, count: null,
  bought_on: null, opened_on: null, best_before: null, location: null, serve: false, glass: null, glass_text: null, notes: null, ...values,
});
const data = (bars: Bar[], items: Item[] = []) => dataWith({ bars, items });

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
  assert.equal(names(c.search("rye_whiskey"))[0], "Rågwhiskey");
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

test("how long something keeps: what the user said first, then the nearest in the tree, then its kind (SPEC §6b)", () => {
  const c = (own: object[] = [], overrides: object[] = []) => new Catalog(builtin, own as never, overrides as never);
  assert.deepEqual([c().keeps("sweet_vermouth"), c().keeps("chardonnay"), c().keeps("gin"), c().keeps("lime")], [60, 4, null, 14]);
  assert.equal(c().saidKeeps("sweet_vermouth"), undefined);
  const said = c([], [{ id: "vermouth", fresh_days: 90 }, { id: "chardonnay", fresh_days: 0 }]);
  assert.deepEqual([said.keeps("sweet_vermouth"), said.saidKeeps("sweet_vermouth"), said.saidKeeps("vermouth"), said.usuallyKeeps("vermouth")], [90, undefined, 90, 60]);
  assert.deepEqual([said.keeps("chardonnay"), said.saidKeeps("chardonnay"), said.usuallyKeeps("chardonnay")], [null, 0, 4]);
  const own = c([{ id: "mine", name: "Mine", kind: "syrup", parent_id: null, fresh_days: 10 }, { id: "plain", name: "Plain", kind: "syrup", parent_id: null, fresh_days: null }]);
  assert.deepEqual([own.keeps("mine"), own.saidKeeps("mine"), own.usuallyKeeps("mine")], [10, 10, 21]);
  assert.deepEqual([own.keeps("plain"), own.saidKeeps("plain")], [21, undefined]);
});

test("swaps come from the user, also for what is built in, and in their order", () => {
  const c = new Catalog(builtin, [{ id: "mine", name: "Mine", kind: "spirit", parent_id: "gin", substitutes: ["vodka"] }], [{ id: "rye_whiskey", substitutes: ["scotch", "bourbon", "gone"] }]);
  assert.deepEqual(c.swaps("rye_whiskey").map((one) => one.id), ["scotch", "bourbon"]);
  assert.deepEqual(c.swaps("bourbon"), []);
  assert.deepEqual(c.swapped().map((one) => one.id).sort(), ["mine", "rye_whiskey"]);
});

test("limes are counted and bottles have spares", () => {
  assert.deepEqual([fieldsFor("fresh").count, fieldsFor("fresh").spares, fieldsFor("fresh").abv], [true, false, false]);
  assert.deepEqual(["mixer", "juice", "wine", "fresh", "syrup"].map((kind) => fieldsFor(kind).serve), [true, true, true, false, false]);
  assert.deepEqual([fieldsFor("spirit").count, fieldsFor("spirit").spares, fieldsFor("wine").vintage], [false, true, true]);
});

test("the glass follows the style, up the tree, then the kind (SPEC §4b)", () => {
  const own = [
    { id: "smoked", name: "Smoked beer", kind: "beer_cider", parent_id: null },
    { id: "hazy", name: "Hazy", kind: "beer_cider", parent_id: "ipa" },
    { id: "ours", name: "Ours", kind: "beer_cider", parent_id: "stout", glass: "mug" },
  ];
  const c = new Catalog(builtin, own);
  const table: Record<string, string[]> = {
    pilsner: ["pilsner"],
    lager: ["lager"],
    mug: ["marzen", "dark_lager", "ours"],
    pint: ["pale_ale", "bitter_ale", "porter", "stout", "brown_ale", "alcohol_free_beer", "cider", "pear_cider", "smoked"],
    ipa: ["ipa", "hazy"],
    wheat_beer: ["wheat_beer"],
    stange: ["kolsch", "altbier"],
    tulip: ["saison", "belgian_strong_ale", "sour_beer"],
    goblet: ["dubbel", "tripel", "quadrupel"],
    snifter: ["imperial_stout", "barley_wine", "cognac"],
    large_red: ["cabernet_sauvignon", "merlot", "rioja"],
    wide_red: ["pinot_noir", "gamay", "nebbiolo"],
    small_white: ["riesling", "sauvignon_blanc", "rose_wine"],
    wide_white: ["chardonnay"],
    flute: ["prosecco", "cava"],
    sparkling_tulip: ["champagne", "cremant", "sparkling_wine"],
    dessert_wine: ["dessert_wine"],
    port: ["ruby_port", "port"],
    coffee_mug: ["milk_coffee", "smoked_tea", "mate", "hot_chocolate"],
    all_purpose: ["red_wine", "syrah", "malbec", "sherry", "fino_sherry", "white_wine", "pinot_grigio", "madeira", "sake"],
    highball: ["cola", "tonic_water", "orange_juice"],
  };
  for (const [glass, ids] of Object.entries(table)) for (const id of ids) assert.equal(c.glass(id), glass, id);
  assert.equal(c.glass("lime"), null);
  // The household's own choice for a style reaches what is below it.
  const changed = new Catalog(builtin, own, [{ id: "ipa", glass: "tulip" }]);
  assert.deepEqual([changed.glass("ipa"), changed.glass("hazy"), changed.glass("pale_ale")], ["tulip", "tulip", "pint"]);
});

test("an ingredient without a strength of its own has that of the one above", () => {
  const c = new Catalog(builtin, [{ id: "g", name: "G", kind: "spirit", parent_id: "gin" }, { id: "x", name: "X", kind: "spirit", parent_id: null }]);
  assert.deepEqual([c.abv("g"), c.abv("x"), c.root("g")?.id], [40, null, "gin"]);
});

test("something missing that is there after all: a new one, or the one that had run out", () => {
  const limes = item({ ingredient_id: "lime", status: "out", bought_on: "2026-01-01", best_before: "2026-01-20", location: "fridge" });
  const there = (items: Item[], at = "a", id = "lime") => nowThere(data([bar("a"), bar("b")], items), catalog(), id, at, "2026-02-01");

  const fresh = there([])!;
  assert.deepEqual([fresh.again, fresh.item.id, fresh.item.bar_id, fresh.item.status, fresh.item.bought_on], [undefined, "", "a", "have", "2026-02-01"]);
  // What keeps from the day it is opened isn't said to be bought today.
  assert.equal(there([], "a", "gin")!.item.bought_on, null);

  const again = there([limes])!;
  assert.equal(again.again, limes);
  assert.deepEqual([again.item.id, again.item.status, again.item.bought_on, again.item.best_before, again.item.location], [limes.id, "have", "2026-02-01", null, "fridge"]);
  assert.ok(there([{ ...limes, bar_id: null }], "b")!.again);

  // Not the good bottle that is kept out of drinks: the recipe would go on missing it.
  assert.equal(there([{ ...limes, unmixed: true }])!.again, undefined);

  // At another bar, or one of several: which is meant can't be told, so it is a new one.
  assert.equal(there([limes], "b")!.again, undefined);
  assert.equal(there([limes, item({ ingredient_id: "lime", status: "out" })])!.again, undefined);
  assert.equal(there([], "a", "nothing_like_it"), undefined);
});
