// Evenings that are prepared, and what to buy for them. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Bar, Buy, Item, Plan, SwizzleData } from "../src/api.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { fromField } from "../src/log.ts";
import { entryOf, onMenu } from "../src/menus.ts";
import { ALL, Catalog } from "../src/model.ts";
import { buyKey, buyText, iceText, isToday, leftText, nextEvening, planBar, planName, planned, planTime, plansOf, wantedOf, withMenu } from "../src/plans.ts";
import { Readiness } from "../src/readiness.ts";
import { Cookbook } from "../src/recipes.ts";
import { builtin, dataWith } from "./fixtures.ts";

const plan = (values: Partial<Plan>): Plan => ({ id: "p", name: null, bar_id: "in", starts_at: fromField("2026-12-31T19:00"), guests: 6, entries: [], notes: null, gone: null, ...values });
const buy = (values: Partial<Buy>): Buy => ({ ingredient_id: "gin", item_id: null, count: null, size_ml: null, ml: null, grams: null, units: {}, left_ml: null, left_count: null, optional: false, maybe: false, versions: [], ...values });
const withSettings = (values: Partial<SwizzleData["settings"]>) => dataWith({ settings: { ...dataWith({}).settings, ...values } });

test("the next evening is first, and is called by its date without a name", () => {
  setLanguageCode("en");
  const [a, b] = [plan({ id: "a", starts_at: fromField("2027-01-05T19:00") }), plan({ id: "b" })];
  assert.deepEqual(plansOf(dataWith({ plans: [a, b] })).map((one) => one.id), ["b", "a"]);
  assert.match(planName(b), /2026/);
  assert.equal(planName(plan({ name: "New Year" })), "New Year");
  assert.match(planTime(plan({ name: "New Year" })), /2026 /);
  assert.doesNotMatch(planTime(plan({})), /2026/);
  assert.equal(planBar(plan({ bar_id: null, gone: { bar: "Cellar" } }), dataWith({})), "Cellar");
});

test("an evening is on the day it is, in the user's own time", () => {
  assert.equal(isToday(plan({}), new Date("2026-12-31T00:05")), true);
  assert.equal(isToday(plan({}), new Date("2026-12-30T23:55")), false);
  assert.equal(isToday(plan({ starts_at: fromField("2026-12-31T23:59") }), new Date("2026-12-31T12:00")), true);
});

test("a new one starts at the next seven o'clock", () => {
  assert.equal(nextEvening(new Date("2026-12-31T10:00")), "2026-12-31T19:00");
  assert.equal(nextEvening(new Date("2026-12-31T19:00")), "2027-01-01T19:00");
});

test("a menu is copied after what is picked, and nothing is there twice", () => {
  const gin = { ...planned(entryOf("version_id", "x")), count: 3, on_menu: false };
  const all = withMenu([gin], [entryOf("item_id", "ipa"), entryOf("version_id", "x")]);
  assert.deepEqual(all, [gin, { version_id: null, item_id: "ipa", ingredient_id: null, count: null, on_menu: true }]);
});

test("what to buy is said as a shop sells it", () => {
  setLanguageCode("en");
  const ml = withSettings({});
  assert.equal(buyText(buy({ count: 2, size_ml: 700 }), ml), "2 × 700 ml");
  assert.equal(buyText(buy({ count: 2, size_ml: 700 }), withSettings({ units: "cl" })), "2 × 70 cl");
  assert.equal(buyText(buy({ count: 8 }), ml), "8");
  assert.equal(buyText(buy({ ml: 900 }), ml), "900 ml");
  assert.equal(buyText(buy({ units: { sprig: 16 } }), ml), "16 sprigs");
  assert.equal(buyText(buy({ units: { top_up: 6 } }), ml), "");
  assert.equal(buyText(buy({}), ml), "");
  assert.equal(buyText(buy({ grams: 2400 }), ml), "3 kg");
  setLanguageCode("sv");
  assert.equal(buyText(buy({ count: 2, size_ml: 700 }), ml), "2 × 700 ml");
  setLanguageCode("en");
});

test("ice is in whole kilos or pounds, and grams when it is little", () => {
  assert.equal(iceText(1000, "g"), "1 kg");
  assert.equal(iceText(1001.5, "g"), "2 kg");
  assert.equal(iceText(620, "g"), "700 g");
  assert.equal(iceText(300, "oz"), "1 lb");
  assert.equal(iceText(1000, "oz"), "3 lb");
});

test("what there is already is said when there is any", () => {
  assert.equal(leftText(buy({ left_count: 2 }), withSettings({})), "2");
  assert.equal(leftText(buy({ left_ml: 300 }), withSettings({})), "300 ml");
  assert.equal(leftText(buy({ count: 9, size_ml: 330, left_ml: 990 }), withSettings({})), "3");
  assert.equal(leftText(buy({ count: 1, size_ml: 700, left_ml: 100 }), withSettings({})), "100 ml");
  assert.equal(leftText(buy({}), withSettings({})), "");
});

test("the shopping list is asked for that very bottle or for the ingredient, each with how much", () => {
  const some = [buy({ count: 1, size_ml: 700 }), buy({ ingredient_id: "ipa", item_id: "fog", count: 6, size_ml: 330 }), buy({ ingredient_id: "sugar" })];
  assert.deepEqual(some.map(buyKey), ["gin", "fog", "sugar"]);
  assert.deepEqual(wantedOf(some, withSettings({})), { item_ids: ["fog"], ingredient_ids: ["gin", "sugar"], amounts: { gin: "1 × 700 ml", fog: "6 × 330 ml" } });
});

test("kinds of beer, wine and soft drink can be served, as plans.py has it", () => {
  const catalog = new Catalog(builtin, [], []);
  for (const id of ["lager", "red_wine", "tonic_water", "cola"]) assert.equal(catalog.served(id), true, id);
  for (const id of ["gin", "lemon", "lemon_juice", "sugar"]) assert.equal(catalog.served(id), false, id);
});

test("a kind is there when the bar has any of it", () => {
  setLanguageCode("en");
  const item = (values: Partial<Item>) => ({ id: "fog", ingredient_id: "ipa", bar_id: "in", status: "have", spares: 0, serve: true, ...values }) as Item;
  const bars = ["in", "out"].map((id) => ({ id, name: id, away: false })) as Bar[];
  const at = (items: Item[], choice: string) => {
    const data = dataWith({ bars, items });
    const catalog = new Catalog(builtin, [], []);
    const book = new Cookbook(builtin, data, catalog);
    return onMenu({ data, catalog, book, ready: new Readiness(data, catalog, book) }, entryOf("ingredient_id", "ipa"), choice);
  };
  const there = at([item({})], "in")!;
  assert.deepEqual([there.kind, there.group, there.name, there.can], ["ipa", "beer", "IPA", true]);
  assert.equal(at([item({})], "out")!.can, false);
  assert.equal(at([item({})], ALL)!.can, true);
  assert.equal(at([item({ status: "out" })], "in")!.can, false);
});
