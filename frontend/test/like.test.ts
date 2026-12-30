// More like this (SPEC §7c). Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Item } from "../src/api.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { drinksLike, ENOUGH, itemsLike, moreLike, nearness } from "../src/like.ts";
import { Catalog } from "../src/model.ts";
import { Cookbook } from "../src/recipes.ts";
import { builtin, dataWith } from "./fixtures.ts";

const catalog = new Catalog(builtin, [{ id: "own_gin", kind: "spirit", name: "Harbour gin", parent_id: "gin" }], []);
const book = new Cookbook(builtin, dataWith({ drink_overrides: [{ id: "boulevardier", hidden: true }] }), catalog);

test("how near two ingredients are is how much of the way down the tree they share", () => {
  assert.equal(nearness("gin", "gin", catalog), 1);
  assert.equal(nearness("gin", "vodka", catalog), 0);
  assert.ok(nearness("single_malt_scotch", "islay_scotch", catalog) > nearness("single_malt_scotch", "bourbon", catalog));
  assert.equal(nearness("own_gin", "london_dry_gin", catalog), 0.5);
});

test("tastes go down the tree, to the household's own ingredients too", () => {
  assert.deepEqual(catalog.tastes("own_gin"), catalog.tastes("gin"));
  assert.equal(catalog.tastes("vodka"), undefined);
});

test("drinks like a drink are the ones a bartender would name, each with why", () => {
  setLanguageCode("en");
  const like = (id: string) => moreLike(book.drink(id)!, book);
  const ids = (id: string) => like(id).map(({ one }) => one.id);
  assert.deepEqual(ids("negroni").slice(0, 2), ["hanky_panky", "martinez"]);
  assert.equal(like("negroni")[0].why, "Also on gin · Stirred and strong · Also with sweet vermouth");
  assert.ok(ids("espresso_martini").includes("white_russian") && ids("old_fashioned").includes("manhattan"));
  for (const drink of book.drinks) {
    const all = drinksLike(drink, book);
    assert.ok(all.every(({ one, score, why }) => one.id !== drink.id && score >= ENOUGH && score <= 1.0001 && why), drink.id);
    assert.ok(!all.some(({ one }) => one.hidden));
    assert.ok(moreLike(drink, book).every(({ one }) => one.id !== drink.riff_of && one.riff_of !== drink.id));
  }
});

test("a beer is matched with beers", () => {
  const item = (id: string, ingredient_id: string, abv: number | null = null) => ({ id, ingredient_id, abv }) as Item;
  const all = [item("a", "ipa", 6.5), item("b", "pale_ale"), item("c", "stout"), item("d", "red_wine"), item("e", "ipa", 7), item("f", "imperial_stout")];
  const alike = itemsLike(all[0], all, catalog);
  assert.deepEqual(alike.map(({ one }) => one.id), ["e", "b", "c"]);
  assert.deepEqual(alike.map(({ why }) => why), ["IPA · Tastes: bitter, fruity", "Ale · Tastes: bitter, fruity", "Beer · Tastes: bitter"]);
});
