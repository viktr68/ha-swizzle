// What the dashboard cards' settings mean (SPEC §7a). Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Bar, Batch, Item, Plan } from "../src/api.ts";
import { atBar, cut, filterOf, freezerOf, frozenBatches, frozenItems, NO_PLACE, on, periodOf, placeOf, statusItems, turnOf } from "../src/card-options.ts";
import { ALL } from "../src/model.ts";
import { comingPlans } from "../src/plans.ts";
import { dataWith } from "./fixtures.ts";

const bar = (id: string, away = false) => ({ id, name: id.toUpperCase(), icon: "mdi:sofa", away }) as unknown as Bar;
const item = (id: string, bar_id: string | null, status: string) => ({ id, bar_id, status }) as unknown as Item;

test("a card without a bar looks at the only one, or at all of them", () => {
  assert.deepEqual(placeOf(dataWith({ bars: [bar("a")] }), undefined), { choice: "a" });
  assert.deepEqual(placeOf(dataWith({ bars: [bar("a"), bar("b")] }), undefined), { choice: ALL });
  assert.deepEqual(placeOf(dataWith({ bars: [bar("a"), bar("b", true)] }), ""), { choice: "a" });
});

test("a card says when its bar is put away or gone", () => {
  const data = dataWith({ bars: [bar("a"), bar("b", true)] });
  assert.deepEqual(placeOf(data, "a"), { choice: "a" });
  assert.deepEqual(placeOf(data, "b"), { away: "B" });
  assert.deepEqual(placeOf(data, "c"), { gone: true });
});

test("a long list is cut, but not to leave out one", () => {
  assert.deepEqual(cut([1, 2, 3, 4], 2), { shown: [1, 2], more: 2 });
  assert.deepEqual(cut([1, 2, 3], 2), { shown: [1, 2, 3], more: 0 });
  for (const rows of [undefined, 0, -1, Number.NaN]) assert.equal(cut([1, 2, 3], rows).more, 0);
});

test("what is low or out is told for the card's bar, with what all bars share", () => {
  const data = dataWith({ bars: [bar("a"), bar("b"), bar("c", true)], items: [item("1", "a", "out"), item("2", "b", "out"), item("3", null, "out"), item("4", "c", "out"), item("5", "a", "low")] });
  const ids = (choice: string, status: "low" | "out") => statusItems(data, choice, status).map((one) => one.id);
  assert.deepEqual(ids("a", "out"), ["1", "3"]);
  assert.deepEqual(ids(ALL, "out"), ["1", "2", "3"]);
  assert.deepEqual(ids("b", "low"), []);
  const old = { days: 60, from: "opened", until: "2026-01-01", why: "opened", state: "past" } as const;
  const past = { ...data, fresh: { "2": old, "4": old, "5": { ...old, state: "close" as const } } };
  assert.deepEqual(statusItems(past, ALL, "past").map((one) => one.id), ["2"]);
});

test("a part shows unless it is switched off", () => {
  assert.deepEqual([on(undefined), on(true), on(false)], [true, true, false]);
});

test("a card's filters are those of a search, and an unknown occasion filters nothing", () => {
  const type = "custom:swizzle-tonight-card";
  assert.deepEqual(filterOf({ type }, ["brunch"]), {});
  assert.deepEqual(filterOf({ type, occasion: "brunch", collection: "c", alcohol_free: true, favourites: true }, ["brunch"]), { occasion: "brunch", collection: "c", family: "non_alcoholic", favourite: true });
  assert.deepEqual(filterOf({ type, occasion: "lunch", alcohol_free: false }, ["brunch"]), {});
});

test("a day begins at midnight where the home is, and a week on Monday", () => {
  const at = (text: string) => new Date(text);
  assert.equal(periodOf("day", at("2027-01-01T04:59:00Z"), "America/New_York") + 1, periodOf("day", at("2027-01-01T05:00:00Z"), "America/New_York"));
  // 2027-01-03 is a Sunday.
  const week = (day: string) => periodOf("week", at(`${day}T12:00:00Z`), "UTC");
  assert.equal(week("2027-01-03"), week("2026-12-28"));
  assert.equal(week("2027-01-04"), week("2027-01-03") + 1);
});

test("the drink of the day is the same everywhere, never twice in a row, and everyone gets a turn", () => {
  const ids = Array.from({ length: 12 }, (_, i) => `drink_${i}`);
  const days = Array.from({ length: 400 }, (_, i) => 20800 + i);
  const picked = days.map((day) => turnOf(ids, day));
  assert.deepEqual(days.map((day) => turnOf([...ids].reverse(), day)), picked);
  assert.ok(picked.every((one, i) => one !== picked[i - 1]));
  assert.equal(new Set(picked).size, ids.length);
  assert.equal(turnOf([], 1), undefined);
  assert.equal(turnOf(["only"], 1), "only");
  // One more to pick from seldom changes whose turn it is.
  const changed = days.filter((day, i) => ![picked[i], "new"].includes(turnOf([...ids, "new"], day)));
  assert.ok(changed.length < days.length / 10, `${changed.length}`);
});

test("evenings and orders are told for the card's bar, or for every bar in use", () => {
  const data = dataWith({ bars: [bar("a"), bar("b"), bar("c", true)] });
  const all = ["a", "b", "c", null].map((bar_id) => ({ bar_id }));
  assert.deepEqual(atBar(data, "a", all), [{ bar_id: "a" }]);
  assert.deepEqual(atBar(data, ALL, all), [{ bar_id: "a" }, { bar_id: "b" }]);
});

test("a prepared evening that nobody started is over the day after", () => {
  const now = new Date(2027, 0, 10, 21, 0);
  const plan = (id: string, day: number, hour: number) => ({ id, starts_at: new Date(2027, 0, day, hour).toISOString() }) as unknown as Plan;
  assert.deepEqual(comingPlans([plan("old", 9, 22), plan("today", 10, 19), plan("next", 12, 19)], now).map((one) => one.id), ["today", "next"]);
});

test("the freezer is the place picked, else the one that is called that", () => {
  const places = [{ id: "s", name: "Hylla" }, { id: "f", name: " Frys " }, { id: "g", name: "Garage" }];
  assert.equal(freezerOf(places, undefined), "f");
  assert.equal(freezerOf(places, "g"), "g");
  assert.equal(freezerOf(places, NO_PLACE), undefined);
  // One that was deleted since.
  assert.equal(freezerOf(places, "x"), "f");
  assert.equal(freezerOf(places.slice(0, 1), undefined), undefined);
});

test("every name Swizzle gives the freezer is known", () => {
  for (const code of ["de", "en", "es", "fr", "it", "nl", "sv"]) {
    const { locations } = JSON.parse(readFileSync(new URL(`../../custom_components/swizzle/data/names/${code}.json`, import.meta.url), "utf8")) as { locations: string[] };
    assert.equal(freezerOf(locations.map((name) => ({ id: name, name })), undefined), locations[2], code);
  }
});

test("what is in the freezer: batches there or without a place, and what isn't out", () => {
  const batch = (id: string, location: string | null, made_on: string, rest = {}) => ({ id, location, made_on, left: 2, bar_id: "a", ...rest }) as unknown as Batch;
  const batches = [batch("1", "f", "2027-01-02"), batch("2", null, "2027-01-01"), batch("3", "s", "2027-01-01"), batch("4", "f", "2027-01-01", { left: 0 }), batch("5", "f", "2027-01-03", { bar_id: "b" })];
  const items = [item("1", "a", "have"), item("2", "a", "out"), item("3", null, "low"), item("4", "a", "have")].map((one, i) => ({ ...one, location: i < 3 ? "f" : "s" }));
  const data = dataWith({ bars: [bar("a"), bar("b"), bar("c", true)], batches, items });
  const ids = (all: { id: string }[]) => all.map((one) => one.id);
  assert.deepEqual(ids(frozenBatches(data, "a", "f")), ["2", "1"]);
  assert.deepEqual(ids(frozenBatches(data, ALL, "f")), ["2", "1", "5"]);
  assert.deepEqual(ids(frozenBatches(data, "a", undefined)), ["2", "3", "1"]);
  assert.deepEqual(ids(frozenItems(data, "a", "f")), ["1", "3"]);
  assert.deepEqual(frozenItems(data, "a", undefined), []);
});
