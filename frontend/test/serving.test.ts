// How cold things are and should be (SPEC §6c). Run: npm test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import type { Hass, Item, Range, RawIngredient } from "../src/api.ts";
import { freezerText, inFreezer } from "../src/batch.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { Catalog } from "../src/model.ts";
import { canFreeze, degrees, degreesOf, freezesAt, rangeText, suits, toC, toField, type Degrees } from "../src/serving.ts";
import { followTemperatures, type Places } from "../src/temperatures.ts";
import { builtin } from "./fixtures.ts";

beforeEach(() => void setLanguageCode("en"));

const catalog = new Catalog(builtin, []);

// tests/test_serving.py holds the server to the same figures.
test("the server and the panel do the same sums", () => {
  const expected = JSON.parse(readFileSync(new URL("../../tests/fixtures/serving.json", import.meta.url), "utf8"));
  for (const [range, at, what] of expected.suits) assert.equal(suits(range, at), what, `${at}`);
  for (const [abv, at] of expected.freezes_at) assert.ok(Math.abs(freezesAt(abv) - at) < 1e-9, `${abv}`);
  for (const [abv, at, what] of expected.in_the_freezer) assert.equal(inFreezer(abv, at), what, `${abv} ${at}`);
  for (const [celsius, unit, text] of expected.shown) assert.equal(degrees(celsius, unit), `${text}\u00a0${unit}`);
});

test("a range is written in Home Assistant's unit", () => {
  assert.equal(rangeText([4, 7], "°C"), "4–7\u00a0°C");
  assert.equal(rangeText([4, 7], "°F"), "39–45\u00a0°F");
  const hass = (temperature?: string) => ({ config: { unit_system: { temperature } } }) as unknown as Hass;
  assert.deepEqual([degreesOf(hass("°F")), degreesOf(hass("°C")), degreesOf(hass()), degreesOf({} as Hass)], ["°F", "°C", "°C", "°C"]);
});

test("what is typed in °F is what the field shows afterwards", () => {
  for (const unit of ["°C", "°F"] as Degrees[]) {
    for (let typed = toField(-10, unit); typed <= toField(80, unit); typed += 0.5) assert.equal(toField(toC(typed, unit), unit), typed, `${typed} ${unit}`);
  }
});

test("how cold something is served goes down the tree, and the household's word goes first", () => {
  const usual = catalog.serves("ipa")!;
  assert.ok(usual);
  assert.equal(catalog.serves("gin"), null);
  const own: RawIngredient = { id: "own", kind: "beer", name: "Garage ale", parent_id: "ipa" };
  const said = new Catalog(builtin, [own], [{ id: "ipa", serve_c: [3, 5] }]);
  assert.deepEqual([said.serves("ipa"), said.serves("own"), said.saidServes("ipa"), said.saidServes("own")], [[3, 5], [3, 5], [3, 5], undefined]);
  assert.deepEqual([said.usuallyServes("ipa"), said.usuallyServes("own")], [usual, [3, 5]]);
  const both = new Catalog(builtin, [{ ...own, serve_c: [10, 12] as Range }], []);
  assert.deepEqual([both.saidServes("own"), both.usuallyServes("own")], [[10, 12], usual]);
  // As the server has it for every one of them.
  for (const one of builtin.ingredients) {
    let up = builtin.ingredients.find((other) => other.id === one.id);
    while (up && !up.serve_c) up = builtin.ingredients.find((other) => other.id === up!.parent_id);
    assert.deepEqual(catalog.serves(one.id), up?.serve_c ?? null, one.id);
  }
});

test("the field is there for beer and wine, and not for a syrup", () => {
  assert.deepEqual(["ipa", "red_wine", "cola", "simple_syrup"].map((one) => catalog.isServed(one)), [true, true, true, false]);
});

test("only what can freeze is said to", () => {
  const item = (ingredient_id: string, abv: number | null = null) => ({ ingredient_id, abv }) as Item;
  assert.equal(canFreeze(item("ipa", 6), -18, catalog), true);
  assert.equal(canFreeze(item("ipa", 6), -3, catalog), false);
  assert.equal(canFreeze(item("gin", 40), -18, catalog), false);
  assert.equal(canFreeze(item("cola"), -18, catalog), true);
  assert.equal(canFreeze(item("cola"), 4, catalog), false);
  // Nobody knows how strong: no warning that may be wrong.
  const own = new Catalog(builtin, [{ id: "own", kind: "spirit", name: "Something", parent_id: null }]);
  assert.equal(canFreeze(item("own"), -30, own), false);
});

test("the freezer's own temperature is named, and the usual one isn't", () => {
  assert.equal(freezerText(37).advice, freezerText(37, undefined).advice);
  assert.doesNotMatch(freezerText(37).advice!, /-1\d/);
  assert.match(freezerText(37, { at: -22, unit: "°C" }).advice!, /^May get icy at -22\u00a0°C/);
  assert.match(freezerText(37, { at: -18, unit: "°F" }).advice!, /^Stays liquid at 0\u00a0°F/);
  assert.equal(freezerText(37, { at: 5, unit: "°C" }).advice, freezerText(37).advice); // in a fridge
  assert.equal(freezerText(undefined, { at: -18, unit: "°C" }).advice, freezerText(undefined).advice);
});

test("one subscription for everything on the page", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let tell: (message: { places: Record<string, number> }) => void = () => {};
  const calls = { asked: 0, stopped: 0 };
  const connection = {
    subscribeMessage: async (heard: typeof tell) => ((calls.asked += 1), (tell = heard), () => void (calls.stopped += 1)),
  } as unknown as NonNullable<Hass["connection"]>;
  const seen: Places[][] = [[], []];
  const stops = seen.map((all) => followTemperatures(connection, (places) => all.push(places)));
  tell({ places: { fridge: 4 } });
  assert.deepEqual(seen, [[undefined, { fridge: 4 }], [undefined, { fridge: 4 }]]);
  stops[0]();
  tell({ places: {} });
  assert.deepEqual([seen[0].length, seen[1].length], [2, 3]);
  stops[1]();
  // Another screen comes at once: it knows already, and nothing is asked anew.
  const late: Places[] = [];
  const stop = followTemperatures(connection, (places) => late.push(places));
  t.mock.timers.tick(60_000);
  assert.deepEqual([late, calls], [[{}], { asked: 1, stopped: 0 }]);
  stop();
  t.mock.timers.tick(60_000);
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(calls, { asked: 1, stopped: 1 });
});
