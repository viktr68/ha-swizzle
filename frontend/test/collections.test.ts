// Collections: the household's own groups of drinks. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Collection, SwizzleData } from "../src/api.ts";
import { collectionsOf, collectionsWith, drinksIn, isGone, moved } from "../src/collections.ts";
import { Catalog } from "../src/model.ts";
import { Cookbook } from "../src/recipes.ts";
import { builtin, dataWith } from "./fixtures.ts";

const collection = (id: string, ...drink_ids: string[]): Collection => ({ id, name: id, note: null, drink_ids });
const home = (own: Partial<SwizzleData>) => {
  const data = dataWith(own);
  return { data, book: new Cookbook(builtin, data, new Catalog(builtin, [], [])) };
};
const hidden = { drink_overrides: [{ id: "daiquiri", hidden: true }] } as Partial<SwizzleData>;

test("collections are listed by name, and a drink can be in several", () => {
  const { data } = home({ collections: [collection("Summer", "negroni"), collection("christmas", "negroni", "daiquiri")] });
  assert.deepEqual(collectionsOf(data).map(({ id }) => id), ["christmas", "Summer"]);
  assert.deepEqual(collectionsWith(data, "negroni").map(({ id }) => id), ["christmas", "Summer"]);
  assert.deepEqual(collectionsWith(data, "daiquiri").map(({ id }) => id), ["christmas"]);
  assert.deepEqual(collectionsWith(data, "manhattan"), []);
});

test("its drinks come in its own order, without the hidden ones and those that are gone", () => {
  const ids = ["negroni", "daiquiri", "no-such-drink", "manhattan"];
  assert.deepEqual(drinksIn(ids, home({}).book).map(({ id }) => id), ["negroni", "daiquiri", "manhattan"]);
  assert.deepEqual(drinksIn(ids, home(hidden).book).map(({ id }) => id), ["negroni", "manhattan"]);
});

test("a drink moves past the next one that is shown, and a hidden one keeps its place", () => {
  const ids = ["negroni", "daiquiri", "manhattan"];
  const { book } = home({});
  assert.deepEqual(moved(ids, "daiquiri", -1, book), ["daiquiri", "negroni", "manhattan"]);
  assert.deepEqual(moved(ids, "negroni", 1, home(hidden).book), ["manhattan", "daiquiri", "negroni"]);
  assert.deepEqual(moved(ids, "negroni", -1, book), ids);
  assert.deepEqual(moved(ids, "manhattan", 1, book), ids);
});

test("drinks can be filtered by a collection, together with a search and the other filters", () => {
  const { book } = home({ collections: [collection("mine", "negroni", "daiquiri"), collection("empty")] });
  const names = (typed: string, filter: object) => book.search(typed, filter).map(({ drink }) => drink.id);
  assert.deepEqual(names("", { collection: "mine" }).sort(), ["daiquiri", "negroni"]);
  assert.deepEqual([...new Set(names("negroni", { collection: "mine" }))], ["negroni"]);
  assert.deepEqual(names("", { collection: "mine", favourite: true }), []);
  assert.deepEqual(names("", { collection: "empty" }), []);
  assert.ok(names("", { collection: "" }).length > 2);
});

test("a filter knows when its collection has been deleted", () => {
  const { data } = home({ collections: [collection("mine")] });
  assert.deepEqual(["", "mine", "deleted"].map((id) => isGone(id, data)), [false, false, true]);
});
