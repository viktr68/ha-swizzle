// The bar a menu starts with (SPEC §4, Menu). Run: npm test.
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import type { Bar, Menu } from "../src/api.ts";
import { rememberBar, rememberedBar } from "../src/device.ts";
import { forgetPicked, menuBar, menuChoice, pickMenuBar } from "../src/menu-bar.ts";
import { ALL } from "../src/model.ts";

const kept = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) } });

const bar = (id: string) => ({ id, name: id, away: false }) as Bar;
const used = [bar("in"), bar("out")];
const ready = { used, pick: (id: string | null) => (id === ALL || used.some((one) => one.id === id) ? id! : used[0].id) };
const menu = (id: string, bar_id: string | null) => ({ id, name: id, bar_id }) as Menu;
const patio = menu("patio", "out");
const any = menu("any", null);

beforeEach(() => {
  kept.clear();
  forgetPicked();
});

test("a menu starts with the bar it is for, and any other with the one looked at", () => {
  rememberBar("in");
  assert.deepEqual([menuChoice(patio, ready), menuChoice(any, ready)], ["out", "in"]);
  rememberBar(ALL);
  assert.deepEqual([menuChoice(patio, ready), menuChoice(any, ready)], ["out", ALL]);
});

test("a bar that is put away or gone is none", () => {
  rememberBar("in");
  assert.equal(menuBar(patio, used), "out");
  assert.equal(menuBar(patio, [used[0]]), undefined);
  assert.equal(menuBar(undefined, used), undefined);
  assert.equal(menuChoice(menu("cellar", "gone"), ready), "in");
});

test("another can be picked, for as long as that menu is looked at, and nothing else follows", () => {
  rememberBar("in");
  for (const choice of [ALL, "in"]) {
    pickMenuBar(patio, used, choice);
    assert.deepEqual([menuChoice(patio, ready), menuChoice(menu("terrace", "out"), ready), rememberedBar()], [choice, "out", "in"]);
  }
  forgetPicked();
  assert.equal(menuChoice(patio, ready), "out");
});

test("a menu for any bar picks for the whole panel, as before", () => {
  pickMenuBar(any, used, "out");
  assert.deepEqual([menuChoice(any, ready), rememberedBar()], ["out", "out"]);
});
