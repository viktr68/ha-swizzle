// The Ingredients page and the pictures of the ingredients (SPEC §4c, §7). Run: npm test.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import type { Item, RawIngredient, SwizzleData } from "../src/api.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { atHome, Catalog } from "../src/model.ts";
import { isStudio, studioUrl } from "../src/studio.ts";
import { ingredientPath, pageOf } from "../src/nav.ts";
import { Cookbook } from "../src/recipes.ts";
import { builtin, dataWith } from "./fixtures.ts";

beforeEach(() => void setLanguageCode("en"));

const FOLDER = new URL("../../custom_components/swizzle/frontend/ingredients/", import.meta.url);
const own = (id: string, values: Partial<RawIngredient> = {}): RawIngredient => ({ id, name: id, kind: "spirit", parent_id: null, photo_ids: [], ...values });
const bookWith = (data: Partial<SwizzleData> = {}) => {
  const all = dataWith(data);
  return new Cookbook(builtin, all, new Catalog(builtin, all.ingredients, all.ingredient_overrides));
};

test("no picture is there that no ingredient has, and each is there in both sizes", () => {
  // They come in batches: one that is missing is no fault, an icon stands in for it.
  if (!existsSync(FOLDER)) return;
  const names = new Set(builtin.ingredients.map((one) => one.picture));
  const files = readdirSync(FOLDER).filter((file) => file !== "small").sort();
  assert.deepEqual(files.filter((file) => !file.endsWith(".webp") || !names.has(file.slice(0, -5))), []);
  assert.deepEqual(readdirSync(new URL("small/", FOLDER)).sort(), files);
  for (const file of files) {
    assert.ok(statSync(new URL(file, FOLDER)).size < 30_000, `${file} is large for what it shows`);
    assert.ok(statSync(new URL(`small/${file}`, FOLDER)).size < 8_000, `small/${file} is large for what it shows`);
  }
});

test("every built-in ingredient has a picture, its own or that of what it is a kind of", () => {
  const catalog = new Catalog(builtin, []);
  assert.deepEqual(builtin.ingredients.filter((one) => !catalog.picture(one.id)).map((one) => one.id), []);
  assert.equal(catalog.picture("london_dry_gin"), "gin");
  assert.notEqual(catalog.picture("lemon"), catalog.picture("lemon_juice"));
});

test("one of the household's own has its closest one's picture, and its photo goes before it", () => {
  const catalog = new Catalog(builtin, [
    own("mine", { parent_id: "gin" }),
    own("photographed", { parent_id: "gin", photo_ids: ["p1", "p2"] }),
    own("below", { parent_id: "photographed" }),
    own("loose"),
  ]);
  assert.deepEqual(["mine", "photographed", "below", "loose"].map((id) => [catalog.picture(id), catalog.photo(id)]), [
    ["gin", undefined],
    ["gin", "p1"],
    ["gin", "p1"],
    [null, undefined],
  ]);
});

test("what is shown of it is a photo, else the picture that ships with Swizzle, and a bottle's own photo goes first", () => {
  const files = globalThis as { __INGREDIENT_FILES__?: object };
  files.__INGREDIENT_FILES__ = { beer: "v1" };
  try {
    const catalog = new Catalog(builtin, [own("fog", { kind: "beer_cider", parent_id: "ipa", photo_ids: ["p1"] }), own("below", { kind: "beer_cider", parent_id: "fog" }), own("loose", { kind: "beer_cider" })]);
    const lead = (id: string) => [catalog.lead(id)?.id, catalog.lead(id)?.of?.id];
    assert.deepEqual(["ipa", "fog", "below"].map(lead), [["ingredient-beer", undefined], ["p1", "fog"], ["p1", "fog"]]);
    assert.equal(catalog.cover({ ingredient_id: "ipa", photo_ids: ["bottle"] }), "bottle");
    assert.equal(catalog.cover({ ingredient_id: "ipa", photo_ids: [] }), "ingredient-beer");
    // Nothing to show: only then is it the glass.
    assert.deepEqual([catalog.lead("loose"), catalog.lead("gin")], [undefined, undefined]);
    assert.ok(isStudio("ingredient-beer"));
    assert.match(studioUrl("ingredient-beer", true), /\/ingredients\/small\/beer\.webp\?v=v1$/);
  } finally {
    delete files.__INGREDIENT_FILES__;
  }
});

test("what counts as an ingredient is what stands below it, but not a flavored one", () => {
  const { counts, flavoured } = new Catalog(builtin, [own("pepper", { parent_id: "vodka", flavoured: true }), own("plain", { parent_id: "vodka" })]).beneath("vodka");
  assert.deepEqual(counts.map((one) => one.id), ["plain"]);
  assert.deepEqual(flavoured.map((one) => one.id).sort(), ["citrus_vodka", "pepper", "vanilla_vodka"]);
});

test("the drinks with an ingredient say what they ask for when that is something else", () => {
  const using = (id: string, data: Partial<SwizzleData> = {}) => {
    const book = bookWith(data);
    return new Map(book.using(id).map(({ drink, uses }) => [drink.id, uses[0]]));
  };
  assert.equal(using("campari").get("negroni")?.asks, undefined);
  assert.ok(using("campari").has("negroni") && !using("campari").has("daiquiri"));
  // Made from it, and what it counts as.
  assert.equal(using("lime").get("daiquiri")?.asks, "lime_juice");
  assert.equal(using("mine", { ingredients: [own("mine", { parent_id: "campari" })] }).get("negroni")?.asks, "campari");
  // A swap the household allows, one way only.
  const swap = { ingredient_overrides: [{ id: "campari", substitutes: ["mine"] }], ingredients: [own("mine", { kind: "liqueur" })] };
  assert.equal(using("mine", swap).get("negroni")?.asks, "campari");
  assert.equal(using("mine", { ingredients: swap.ingredients }).size, 0);
  // Hidden drinks are left out, and a garnish counts.
  assert.ok(!using("campari", { drink_overrides: [{ id: "negroni", hidden: true }] }).has("negroni"));
  const garnish = builtin.versions.find((version) => version.garnish.length && !version.lines.some((line) => line.ingredient_id === version.garnish[0].ingredient_id))!;
  assert.ok(using(garnish.garnish[0].ingredient_id).has(garnish.drink_id));
});

test("a flavored one goes only where it is asked for", () => {
  const plain = bookWith().using("vodka").map(({ drink }) => drink.id);
  const citrus = bookWith().using("citrus_vodka").map(({ drink }) => drink.id);
  const asks = (id: string) => builtin.versions.filter((version) => version.lines.some((line) => line.ingredient_id === id)).map((version) => version.drink_id);
  assert.deepEqual(new Set(citrus), new Set(asks("citrus_vodka")));
  assert.deepEqual(new Set(plain), new Set(asks("vodka")));
});

test("at home is what there is some of at a bar in use, and what that counts as", () => {
  const item = (values: Partial<Item>) => ({ id: "i", bar_id: "a", ingredient_id: "gin", status: "have", spares: 0, ...values }) as Item;
  const bars = [{ id: "a", name: "A", icon: "", away: false, notes: null }, { id: "b", name: "B", icon: "", away: true, notes: null }];
  const catalog = new Catalog(builtin, []);
  const home = (...items: Item[]) => [...atHome(dataWith({ bars, items }), catalog)].sort();
  assert.deepEqual(home(item({ ingredient_id: "london_dry_gin" })), ["gin", "london_dry_gin"]);
  assert.deepEqual(home(item({ status: "out" }), item({ bar_id: "b" })), []);
  assert.deepEqual(home(item({ status: "out", spares: 1 })), ["gin"]);
  assert.deepEqual(home(item({ bar_id: null, ingredient_id: "citrus_vodka" })), ["citrus_vodka"]);
});

test("an ingredient has an address of its own", () => {
  assert.equal(ingredientPath("gin"), "/swizzle/bar/ingredient/gin");
  assert.deepEqual(pageOf("/bar/ingredient/gin"), ["ingredient", "gin"]);
});
