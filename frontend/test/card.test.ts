// What the dashboard cards' settings mean (SPEC §7a). Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Bar, Item } from "../src/api.ts";
import { cut, on, placeOf, statusItems } from "../src/card-options.ts";
import { ALL } from "../src/model.ts";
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
