// The log, and what is said about amounts. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Item, Pour, SwizzleData } from "../src/api.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { byDay, dayOf, fromField, Log, NO_LOG_FILTERS, toField } from "../src/log.ts";
import { Catalog, stock } from "../src/model.ts";
import { Readiness } from "../src/readiness.ts";
import { Cookbook, differences } from "../src/recipes.ts";
import { fromGrams, fromMl, toGrams, toMl, toStep } from "../src/units.ts";
import { builtin, dataWith } from "./fixtures.ts";

const POUR: Pour = {
  id: "", drink_id: null, version_id: null, item_id: null, bar_id: "b1", made_on: "2026-12-30T18:00:00+00:00", made_by: "me", servings: 1, serving: null,
  for: null, notes: null, changes: null, ratings: {}, items_used: [], photo_ids: [], gone: null,
};
const negroni = builtin.versions.find((one) => one.drink_id === "negroni")!;
const item = (values: Partial<Item>): Item => ({
  id: "ipa", ingredient_id: "ipa", bar_id: "b1", status: "have", label: "Fog", producer: "Brewery", vintage: null, spares: 0, count: null, size_ml: null, remaining_ml: null,
  empty_g: null, full_g: null, amount_at: null, bought_on: null, opened_on: null, best_before: null, abv: null, serve: true, not_first: false, homemade: false, off_menu: false, glass: null, glass_text: null, location: null, notes: null, photo_ids: [],
  ...values,
} as Item);

const pours: Pour[] = [
  { ...POUR, id: "old", drink_id: "negroni", version_id: negroni.id, made_on: "2026-12-28T18:00:00+00:00", ratings: { me: 4, guest: 5 } },
  { ...POUR, id: "new", drink_id: "negroni", version_id: negroni.id, made_by: "guest", ratings: { guest: 2.5 } },
  { ...POUR, id: "beer", item_id: "ipa", serving: "bottle", servings: 2, made_on: "2026-12-29T18:00:00+00:00", ratings: { me: 3 } },
  // The same beer, from a bar where it has been deleted since.
  { ...POUR, id: "gone", serving: "glass", made_on: "2026-12-27T18:00:00+00:00", gone: { ingredient_id: "ipa", label: "Fog", producer: "Brewery" } },
  { ...POUR, id: "lost", drink_id: null, made_on: "2026-12-26T18:00:00+00:00", gone: { drink: "Our sour", version: "Tart" } },
];
const app = (own: Partial<SwizzleData> = {}) => {
  const data = dataWith({ items: [item({})], pours, people: { me: "Kim", guest: "Lou" }, favourites: ["daiquiri.classic"], ...own });
  const catalog = new Catalog(builtin, [], []);
  const book = new Cookbook(builtin, data, catalog);
  return { data, catalog, book, log: new Log(data, catalog, book) };
};
const ids = (some: Pour[]) => some.map((one) => one.id);

test("the log is newest first, and filtered by drink, by what was served, person and rating", () => {
  setLanguageCode("en");
  const { log } = app();
  const by = (change: Partial<typeof NO_LOG_FILTERS>) => ids(log.filter({ ...NO_LOG_FILTERS, ...change }));
  assert.deepEqual(by({}), ["new", "beer", "old", "gone", "lost"]);
  assert.deepEqual(by({ what: "drinks" }), ["new", "old", "lost"]);
  assert.deepEqual(by({ what: "served" }), ["beer", "gone"]);
  assert.deepEqual(by({ what: "drink:negroni" }), ["new", "old"]);
  assert.deepEqual(by({ who: "guest" }), ["new"]);
  assert.deepEqual(by({ rating: "4" }), ["old"]); // 4 and 5 are 4.5 together
  assert.deepEqual(by({ rating: "none" }), ["new", "gone", "lost"]);
  assert.deepEqual(log.whats(true).map((one) => one.name), ["Fog"]);
});

test("ratings of the same thing are shown together, also from a bottle that is gone", () => {
  const { log } = app();
  assert.deepEqual(ids(log.ofThing(item({ id: "another", bar_id: "b2" }))), ["beer", "gone"]);
  assert.deepEqual(ids(log.ofThing(item({ vintage: 2020 }))), []);
  assert.deepEqual(log.rated(log.ofDrink("negroni")), { stars: 11.5 / 3, count: 3 });
  assert.equal(log.rated([]), undefined);
});

test("what is gone keeps its name", () => {
  const { log } = app();
  assert.deepEqual(["beer", "gone", "lost"].map((id) => log.name(log.pour(id)!)), ["Fog", "Fog", "Our sour"]);
  assert.equal(log.versionName(log.pour("lost")!), "Tart");
  assert.equal(log.howMany(log.pour("beer")!), "2 bottles or cans");
});

test("a read-only user changes only what they logged themselves", () => {
  const can = (read_only: boolean) => { const { log } = app({ access: { read_only, admin: false, user_id: "me" } }); return ["old", "new"].map((id) => log.canChange(log.pour(id)!)); };
  assert.deepEqual(can(true), [true, false]);
  assert.deepEqual(can(false), [true, true]);
});

test("what was done differently is told as the difference from the recipe", () => {
  const lines = negroni.lines.map((line, i) => (i ? line : { ...line, amount: line.amount! + 15 }));
  const { book, log } = app({ pours: [{ ...pours[1], changes: { lines, garnish: negroni.garnish } }] });
  const pour = log.pours[0];
  assert.equal(differences(book.version(negroni.id)!, log.made(pour)!, book, "ml").length, 1);
});

test("the filters: favourites and not made yet", () => {
  const { book } = app();
  assert.deepEqual(book.search("", { favourite: true }).map(({ drink }) => drink.id), ["daiquiri"]);
  assert.deepEqual(book.search("negroni", { favourite: true }), []);
  const unmade = book.search("", { unmade: true }).map(({ drink }) => drink.id);
  assert.equal(unmade.includes("negroni"), false);
  assert.equal(unmade.length, book.drinks.length - 1);
});

test("a version is a favourite by itself", () => {
  const raw = (id: string, name: string) => ({ ...builtin.versions.find((one) => one.id === "negroni.classic")!, id, name, photo_ids: [], created_by: "me" });
  const versions = [raw("mild", "Mild"), raw("dry", "Dry")] as SwizzleData["versions"];
  const { book } = app({ versions, favourites: ["dry", "daiquiri.classic"] });
  const found = (typed: string, filter = {}) => book.search(typed, { favourite: true, ...filter }).map(({ version }) => version?.id);
  assert.deepEqual(found(""), ["daiquiri.classic", "dry"]);
  assert.deepEqual(found("negroni"), ["dry"]);
  assert.deepEqual(found("", { spirit: "gin" }), ["dry"]);
  assert.deepEqual(book.favourites(book.drink("negroni")!).map((one) => one.name), ["Dry"]);
  // The classic alone leaves the others out.
  assert.deepEqual(app({ versions, favourites: ["negroni.classic"] }).book.search("", { favourite: true }).map(({ version }) => version?.id), ["negroni.classic"]);
});

test("a time goes into its field and back, by day on this device", () => {
  const now = new Date(2026, 11, 30, 0, 15).toISOString();
  assert.equal(toField(now), "2026-12-30T00:15");
  assert.equal(fromField(toField(now)), now);
  assert.equal(dayOf(now), "2026-12-30");
  assert.deepEqual(byDay(app().log.pours).map((day) => day.pours.length), [1, 1, 1, 1, 1]);
});

test("ml and grams as the household reads them: an ounce on a scale is not the ounce of a recipe", () => {
  assert.deepEqual([fromMl(394.1, "ml"), fromMl(394.1, "cl"), fromMl(394.1, "oz")], [394, 39.4, 13.1]);
  assert.deepEqual([toMl(2, "oz"), toMl(12.5, "cl"), toStep(40, "oz")], [60, 125, 1.33]);
  assert.deepEqual([fromGrams(930, "g"), fromGrams(930, "oz")], [930, 32.8]);
  assert.equal(Math.round(toGrams(32.8, "oz") * 10) / 10, 929.9);
});

test("a line there isn't enough for says how much is left", () => {
  const { data, catalog, book } = app({ settings: { ...dataWith({}).settings, units: "oz" } });
  const ready = new Readiness(data, catalog, book);
  setLanguageCode("en");
  assert.equal(ready.line({ how: "not_enough", item_id: "ipa", left: 15, buy: "gin" }, "gin"), "not enough: ½ oz left");
  setLanguageCode("sv");
  assert.equal(ready.line({ how: "not_enough", item_id: "ipa", left: 15, buy: "gin" }, "gin"), "räcker inte: ½ oz kvar");
  setLanguageCode("en");
});

test("undo puts back the amount and since when it was right", () => {
  const was = item({ size_ml: 700, remaining_ml: 300, amount_at: "2026-12-30T18:00:00+00:00", status: "low", spares: 1 });
  assert.deepEqual(stock(was), { status: "low", count: null, spares: 1, size_ml: 700, remaining_ml: 300, amount_at: was.amount_at, bought_on: null, opened_on: null, best_before: null, not_first: false, homemade: false });
});

test("a pour without a photo shows the one of what it is of", () => {
  const { log } = app({ items: [item({ photo_ids: ["bottle"] })], version_overrides: [{ id: negroni.id, photo_ids: ["classic"] }] });
  const photo = (id: string) => log.photo(log.pour(id)!);
  assert.deepEqual(["old", "beer", "gone", "lost"].map(photo), ["classic", "bottle", undefined, undefined]);
  assert.equal(log.photo({ ...log.pour("old")!, photo_ids: ["own"] }), "own");
});
