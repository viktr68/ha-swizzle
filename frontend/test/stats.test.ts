// What Stats and Your year work out themselves; the counting is tested in tests/test_stats.py. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Hass, Pour, RawVersion, Stats } from "../src/api.ts";
import { Catalog, TASTES } from "../src/model.ts";
import { Cookbook } from "../src/recipes.ts";
import { apart, changedMost, drinkName, isEven, tasteRows, versionName, yearNow } from "../src/stats.ts";
import { builtin, dataWith } from "./fixtures.ts";

const classic = builtin.versions.find((one) => one.id === "negroni.classic")!;
const own = (id: string, more: Partial<RawVersion>): RawVersion => ({ ...classic, id, name: id, ...more });
const twice = (at: number) => classic.lines.map((line, i) => (i <= at ? { ...line, amount: line.amount! * 2 } : line));
const bookWith = (...versions: RawVersion[]) => {
  const data = dataWith({ versions });
  return new Cookbook(builtin, data, new Catalog(builtin, data.ingredients));
};

test("a drink and a version that are gone keep the name the log has", () => {
  const book = bookWith();
  assert.equal(drinkName({ drink_id: "negroni", name: "Old name" }, book), "Negroni");
  assert.equal(drinkName({ drink_id: null, name: "Hot stuff" }, book), "Hot stuff");
  assert.equal(versionName({ version_id: "negroni.classic", name: null }, book), "Classic");
  assert.equal(versionName({ version_id: null, name: "Ours" }, book), "Ours");
});

test("no version won when both have the same stars on the screen", () => {
  const won = (...stars: number[]) => ({ drink_id: "negroni", name: null, versions: stars.map((one) => ({ version_id: null, name: "x", stars: one, pours: 1 })) });
  assert.equal(isEven(won(4, 4)), true);
  assert.equal(isEven(won(3.94, 3.89)), true);
  assert.equal(isEven(won(4.33, 3.5)), false);
});

const taste = (high: Record<string, number>, rest: Record<string, number>): Stats["taste"] => ({
  pours: 12, needed: 10, average: 3.5, high: { pours: 6, tastes: high }, rest: { pours: 6, tastes: rest },
});

test("your taste says what there is more and less of in what you rate high, the most telling first", () => {
  const rows = tasteRows(taste({ sour: 1.5, bitter: 1, sweet: 0.5, herbal: 0.6 }, { sour: 1, bitter: 0.2, sweet: 1.4, herbal: 0.5 }));
  assert.deepEqual(rows.map((one) => one.taste), TASTES.filter((one) => ["sour", "bitter", "sweet", "herbal"].includes(one)));
  assert.deepEqual(apart(rows), { more: ["bitter", "sour"], less: ["sweet"] });
});

test("tastes that are much the same aren't told apart", () => {
  assert.deepEqual(apart(tasteRows(taste({ sour: 1.1 }, { sour: 1 }))), { more: [], less: [] });
});

test("the version that changed most differs the most from what it is based on", () => {
  const book = bookWith(
    own("a little", { based_on: "negroni.classic", lines: twice(0) }),
    own("a lot", { based_on: "negroni.classic", lines: twice(2) }),
    // Next to nothing changed from the one it is based on, though it is far from the classic.
    own("a lot, and ice", { based_on: "a lot", lines: twice(2), glass: "coupe" }),
  );
  const most = changedMost(["a little", "a lot", "a lot, and ice"], book, "ml")!;
  assert.deepEqual([most.version.id, most.from.id, most.changes.length], ["a lot", "negroni.classic", 3]);
  // One whose own start is gone is held against the drink's first version.
  assert.equal(changedMost(["b"], bookWith(own("b", { based_on: null, lines: twice(1) })), "ml")!.from.id, "negroni.classic");
  assert.equal(changedMost(["the same", "gone"], bookWith(own("the same", { based_on: "negroni.classic" })), "ml"), undefined);
});

test("the look back is offered in December, by the clock where the home is", () => {
  const hass = { config: { time_zone: "America/New_York" } } as Hass;
  const data = dataWith({ pours: [{ made_on: "2026-05-01T20:00:00+00:00" } as Pour] });
  assert.equal(yearNow(data, hass, new Date("2026-12-01T04:59:00Z")), undefined); // still November there
  assert.equal(yearNow(data, hass, new Date("2026-12-01T05:00:00Z")), 2026);
  assert.equal(yearNow(data, hass, new Date("2027-01-01T04:59:00Z")), 2026); // New Year's Eve there
  assert.equal(yearNow(data, hass, new Date("2027-01-01T05:00:00Z")), undefined);
  assert.equal(yearNow(dataWith({}), hass, new Date("2026-12-24T12:00:00Z")), undefined);
});
