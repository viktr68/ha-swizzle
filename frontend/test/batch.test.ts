import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Batch, Item, Line } from "../src/api.ts";
import { atBar, bottleFor, canBatch, drinksIn, forTheDay, freezerText, goesIn, inFreezer, mlText, ofOne, SERVED, SIZES, strengthIn, toAdd, tooLittle, usualServed, usualWater, where } from "../src/batch.ts";
import { Catalog } from "../src/model.ts";
import { Cookbook } from "../src/recipes.ts";
import { builtin, dataWith } from "./fixtures.ts";

const catalog = new Catalog(builtin, []);
const book = new Cookbook(builtin, dataWith({}), catalog);
const line = (ingredient_id: string, more: Partial<Line> = {}): Line => ({ ingredient_id, amount: 30, unit: "ml", how: null, optional: false, item_id: null, note: null, ...more });

interface Sums {
  hand: number[];
  where: string[];
  one: number;
  water: Record<string, number>;
  drinks: Record<string, number>;
  percent: number | null;
  freezer: string | null;
}

// tests/test_bottling.py holds the server to the same numbers.
test("the server and the panel do the same sums", () => {
  const expected = JSON.parse(readFileSync(new URL("../../tests/fixtures/batches.json", import.meta.url), "utf8")) as Record<string, Sums>;
  const can = builtin.versions.filter((one) => canBatch(book.version(one.id)!, catalog)).map((one) => one.id);
  assert.deepEqual(can.sort(), Object.keys(expected).sort());
  for (const [id, sums] of Object.entries(expected)) {
    const version = book.version(id)!;
    assert.deepEqual(forTheDay(version, catalog), sums.hand, id);
    const put = goesIn(version, catalog, sums.hand);
    const one = ofOne(version, put);
    assert.deepEqual(version.lines.map((each) => where(each, catalog)), sums.where, id);
    assert.ok(Math.abs(one - sums.one) < 0.001, id);
    for (const served of SERVED) {
      const water = usualWater(version, served);
      assert.ok(Math.abs(water - sums.water[served]) < 1e-9, `${id} ${served}`);
      assert.equal(drinksIn(700, one * (1 + water)), sums.drinks[served], `${id} ${served}`);
    }
    const abv = strengthIn(version, put, usualWater(version, "straight"), catalog);
    if (sums.percent === null) assert.equal(abv, undefined, id);
    else {
      assert.ok(Math.abs(abv! - sums.percent) < 0.001, id);
      assert.equal(inFreezer(abv!), sums.freezer, id);
    }
  }
});

test("a sour is shaken from the bottle, a Negroni goes over ice and a Martini comes cold", () => {
  const served = (id: string, byHand: number[] = []) => {
    const version = book.version(id)!;
    return usualServed(version, goesIn(version, catalog, byHand), catalog);
  };
  assert.equal(served("whiskey_sour.classic"), "usual");
  assert.equal(served("negroni.classic"), "ice");
  assert.equal(served("dry_martini.classic"), "straight");
  // Fizz on top is no reason to shake.
  assert.equal(served("americano.classic"), "ice");
  // With the lemon in it, nothing is left to shake it with.
  const lemon = book.version("whiskey_sour.classic")!.lines.findIndex((one) => one.ingredient_id === "lemon_juice");
  assert.notEqual(served("whiskey_sour.classic", [lemon]), "usual");
});

test("a jug for the same day begins with the juice in it, over ice", () => {
  const mary = book.version("bloody_mary.classic")!;
  const put = goesIn(mary, catalog, forTheDay(mary, catalog));
  assert.equal(put.length, mary.lines.length);
  assert.equal(usualServed(mary, put, catalog), "ice");
  // Nothing in it has alcohol: no strength is said, but the fridge is.
  const { strength, advice } = freezerText(0);
  assert.equal(strength, "");
  assert.match(advice, /fridge/);
});

test("a number of drinks says which bottle", () => {
  assert.equal(bottleFor(475), 500);
  assert.equal(bottleFor(476), 700);
  assert.equal(bottleFor(950), 1000);
  assert.equal(bottleFor(951), undefined);
  assert.equal(drinksIn(50, 99), 0);
});

test("the bottle to fill is in the household's unit", () => {
  assert.deepEqual(SIZES.map((size) => mlText(size, "oz")), ["16.7 oz", "23.3 oz", "25 oz", "33.3 oz"]);
  assert.deepEqual(SIZES.map((size) => mlText(size, "cl")), ["50 cl", "70 cl", "75 cl", "100 cl"]);
});

test("nothing is said about the freezer when nobody knows how strong it is", () => {
  const own = new Catalog(builtin, [{ id: "moon", name: "Moonshine", kind: "spirit", parent_id: null }]);
  const recipe = { lines: [line("moon"), line("sweet_vermouth")], serves: 1, method: "stir", ice: "cubes" };
  assert.equal(strengthIn(recipe, [0, 1], 0.2, own), undefined);
  assert.equal(freezerText(undefined).strength, "");
  assert.match(freezerText(undefined).advice, /isn't known/);
  assert.deepEqual([inFreezer(35), inFreezer(34.9), inFreezer(25), inFreezer(24.9)], ["liquid", "icy", "icy", "fridge"]);
});

test("the household's own bottle says how strong it is, where it can only be one strength", () => {
  const recipe = { lines: [line("gin"), line("sweet_vermouth")], serves: 1, method: "stir", ice: "cubes" };
  const bottle = (id: string, abv: number | null, more = {}) => ({ id: `${id}${abv}`, ingredient_id: id, bar_id: "home", status: "ok", spares: 0, abv, ...more }) as unknown as Item;
  const strong = (...items: Item[]) => strengthIn(recipe, [0], 0, catalog, atBar(items, "home"));
  const usual = strong();
  assert.equal(usual, catalog.abv("gin"));
  assert.equal(strong(bottle("london_dry_gin", 57)), 57);
  assert.equal(strong(bottle("gin", 57), bottle("gin", 43)), usual);
  assert.equal(strong(bottle("gin", 57, { bar_id: "cabin" })), usual);
  assert.equal(strong(bottle("gin", 57, { status: "out" })), usual);
  assert.equal(strong(bottle("gin", null)), usual);
});

test("what is added is for one drink, whatever the recipe makes", () => {
  const batch = { lines: [line("gin"), line("prosecco", { amount: 300 }), line("soda_water", { amount: null, unit: "top_up" })], garnish: [line("orange", { amount: 2, unit: "slice" })], put: [0], serves: 4 } as unknown as Batch;
  const { lines, garnish } = toAdd(batch);
  assert.deepEqual(lines.map((one) => [one.ingredient_id, one.amount]), [["prosecco", 75], ["soda_water", null]]);
  assert.equal(garnish[0].amount, 0.5);
});

test("too little of something is only said when that is known", () => {
  const recipe = { lines: [line("gin"), line("campari")], serves: 1, method: "stir", ice: "cubes" };
  const item = (more: Partial<Item>) => ({ id: "x", bar_id: "home", status: "have", spares: 0, size_ml: 700, remaining_ml: 100, ingredient_id: "gin", ...more }) as Item;
  const short = (...items: Item[]) => tooLittle(recipe, [0, 1], 7, items, "home", catalog);
  assert.deepEqual(short(item({})), [{ id: "gin", left: 100 }]);
  assert.deepEqual(short(item({ ingredient_id: "london_dry_gin" })), [{ id: "gin", left: 100 }]);
  assert.deepEqual(short(item({ spares: 1 })), []);
  assert.deepEqual(short(item({}), item({ id: "y", remaining_ml: null })), []);
  assert.deepEqual(short(item({ bar_id: "cellar" })), []);
});
