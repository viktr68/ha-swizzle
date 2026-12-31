// The studio pictures of the built-in drinks (SPEC §4d). Run: npm test.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import type { Builtin, RawVersion, SwizzleData } from "../src/api.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { Catalog } from "../src/model.ts";
import { Cookbook } from "../src/recipes.ts";
import { isStudio, studioOf, studioUrl } from "../src/studio.ts";
import { builtin, dataWith } from "./fixtures.ts";

const FOLDER = new URL("../../custom_components/swizzle/frontend/drinks/", import.meta.url);
/** What the build writes in: the pictures there are. */
const there = (...names: string[]) => void ((globalThis as { __DRINK_FILES__?: object }).__DRINK_FILES__ = Object.fromEntries(names.map((name) => [name, "v1"])));

beforeEach(() => {
  setLanguageCode("en");
  there("negroni", "dry_martini");
});

const book = (data: Partial<SwizzleData> = {}, from: Builtin = builtin) => {
  const all = dataWith(data);
  return new Cookbook(from, all, new Catalog(from, all.ingredients));
};
const mine = (of: string, more: Partial<RawVersion> = {}): RawVersion => ({ ...builtin.versions.find((one) => one.id === `${of}.classic`)!, id: "mine", name: "Mine", photo_ids: [], ...more });
/** The picture a version has where it has no photo, and which version it is of. */
const lent = (b: Cookbook, id: string) => {
  const found = b.borrowed(b.version(id)!);
  return found && [found.id, found.of?.id ?? null];
};

test("no picture is there that no drink has, and each is there in both sizes", () => {
  // They come in batches: one that is missing is no fault, the glass is shown.
  const names = new Set(builtin.drinks.map((one) => one.picture ?? one.id));
  const files = readdirSync(FOLDER).filter((file) => file !== "small").sort();
  assert.ok(files.length >= 10);
  assert.deepEqual(files.filter((file) => !file.endsWith(".webp") || !names.has(file.slice(0, -5))), []);
  assert.deepEqual(readdirSync(new URL("small/", FOLDER)).sort(), files);
  for (const file of files) {
    assert.ok(statSync(new URL(file, FOLDER)).size < 40_000, `${file} is large for what it shows`);
    assert.ok(statSync(new URL(`small/${file}`, FOLDER)).size < 12_000, `small/${file} is large for what it shows`);
  }
});

test("a studio picture is only there when it was made, and a drink can have another's", () => {
  assert.equal(studioOf({ id: "negroni" }), "studio-negroni");
  assert.equal(studioOf({ id: "daiquiri" }), undefined);
  assert.equal(studioOf({ id: "boulevardier", picture: "negroni" }), "studio-negroni");
  // Not its own, even if that were there.
  assert.equal(studioOf({ id: "negroni", picture: "daiquiri" }), undefined);
  assert.deepEqual([isStudio("studio-negroni"), isStudio("0123456789abcdef")], [true, false]);
  assert.match(studioUrl("studio-negroni", true), /\/drinks\/small\/negroni\.webp\?v=v1$/);
  assert.match(studioUrl("studio-negroni", false), /\/drinks\/negroni\.webp\?v=v1$/);

  const drinks = builtin.drinks.map((one) => (one.id === "virgin_mary" ? { ...one, picture: "bloody_mary" } : one));
  there("bloody_mary");
  const b = book({}, { ...builtin, drinks });
  assert.deepEqual([b.cover(b.drink("virgin_mary")!), lent(b, "virgin_mary.classic")], ["studio-bloody_mary", ["studio-bloody_mary", "virgin_mary.classic"]]);
});

test("the household's photos go first, and the studio picture before the glass", () => {
  const cover = (data: Partial<SwizzleData>, version?: string) => {
    const b = book({ versions: [mine("negroni")], ...data });
    return b.cover(b.drink("negroni")!, version ? b.version(version) : undefined);
  };
  assert.equal(cover({}), "studio-negroni");
  assert.equal(cover({}, "mine"), "studio-negroni");
  assert.equal(cover({ drink_overrides: [{ id: "negroni", house_version_id: "mine" }] }), "studio-negroni");
  // Any photo there is, by the rules there were: of the drink, of the classic, of the version itself.
  assert.equal(cover({ drink_overrides: [{ id: "negroni", photo_ids: ["d1"] }] }), "d1");
  assert.equal(cover({ drink_overrides: [{ id: "negroni", photo_ids: ["d1"] }] }, "mine"), "d1");
  assert.equal(cover({ version_overrides: [{ id: "negroni.classic", photo_ids: ["c1"] }] }, "mine"), "c1");
  assert.equal(cover({ versions: [mine("negroni", { photo_ids: ["m1"] })] }, "mine"), "m1");
  const b = book();
  assert.equal(b.cover(b.drink("daiquiri")!), undefined);
});

test("a version borrows the classic's studio picture, and it is never one of its photos", () => {
  const b = book({ versions: [mine("negroni")] });
  assert.deepEqual(lent(b, "mine"), ["studio-negroni", "negroni.classic"]);
  // A second built-in version does the same, and the classic's is its own.
  assert.deepEqual(lent(b, "dry_martini.fifty_fifty"), ["studio-dry_martini", "dry_martini.classic"]);
  assert.deepEqual(lent(b, "negroni.classic"), ["studio-negroni", "negroni.classic"]);
  assert.deepEqual([b.version("mine")!.photo_ids, b.version("negroni.classic")!.photo_ids, b.drink("negroni")!.photo_ids], [[], [], []]);
  // Adding a photo replaces it.
  assert.equal(lent(book({ versions: [mine("negroni", { photo_ids: ["m1"] })] }), "mine"), undefined);
});

test("a drink the household added has none, whatever it is called", () => {
  const own = { id: "negroni2", name: "Negroni", aliases: [], families: [], occasions: [], riff_of: "negroni", picture: "negroni" };
  const b = book({ drinks: [own], versions: [mine("negroni", { drink_id: "negroni2", based_on: null })] });
  assert.equal(b.cover(b.drink("negroni2")!), undefined);
});
