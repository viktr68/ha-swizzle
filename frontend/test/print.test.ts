// The printed menu and its texts. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Bar, Item, Menu, SwizzleData } from "../src/api.ts";
import { fileName, wrapWords } from "../src/canvas.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { PRINT_OPTIONS, printDocument, printGroups } from "../src/menu-print.ts";
import { entryOf } from "../src/menus.ts";
import { Catalog } from "../src/model.ts";
import { Readiness } from "../src/readiness.ts";
import { Cookbook } from "../src/recipes.ts";
import { builtin, dataWith } from "./fixtures.ts";

const house = (drink: string) => builtin.versions.find((one) => one.drink_id === drink)!.id;
const item = (values: Partial<Item>) => ({ id: "ipa", ingredient_id: "ipa", bar_id: "in", status: "have", label: "Fog & <Mist>", producer: "Harbour", vintage: null, spares: 0, serve: true, off_menu: false, abv: 6.5, glass: null, glass_text: null, notes: "from Kim", photo_ids: [], ...values }) as Item;
const home = (own: Partial<SwizzleData> = {}) => {
  const data = dataWith({
    bars: [{ id: "in", name: "In", icon: "", away: false, tools: [] } as unknown as Bar], items: [item({})],
    matches: { bars: { in: { drinks: {}, versions: {}, served: [], bottled: [] } }, drinks: {}, buy_next: [], out: [] } as unknown as SwizzleData["matches"], ...own,
  });
  const catalog = new Catalog(builtin, [], []);
  const book = new Cookbook(builtin, data, catalog);
  const ready = new Readiness(data, catalog, book);
  ready.version = (id: string) => ({ version: book.version(id)!, match: { state: id === house("negroni") ? "ready" : "short" } }) as never;
  return { data, catalog, book, ready };
};
const menu: Menu = { id: "m", name: "Friday", only_makeable: false, notes: "Kim hates gin", entries: [entryOf("version_id", house("negroni")), entryOf("version_id", house("daiquiri")), entryOf("item_id", "ipa")] };

test("a printed menu has what was ticked, and only what can be made when the menu says so", () => {
  setLanguageCode("en");
  const all = { ...PRINT_OPTIONS, glass: true, strength: true };
  const [drinks, beer] = printGroups(home(), menu, "in", all);
  assert.deepEqual([drinks.title, beer.title], ["Drinks", "Beer and cider"]);
  assert.deepEqual(drinks.rows.map((row) => row.name), ["Negroni", "Daiquiri"]);
  assert.equal(drinks.rows[0].about, "gin, Campari, sweet vermouth"); // not the garnish
  assert.match(drinks.rows[0].facts, /^about \d+% · Rocks glass$/);
  assert.deepEqual(beer.rows[0], { name: "Fog & <Mist>", about: "Harbour · IPA", facts: "6.5% · IPA glass", glass: "ipa" });
  const few = printGroups(home(), { ...menu, only_makeable: true, entries: menu.entries.slice(0, 2) }, "in", { ...PRINT_OPTIONS, ingredients: false, drawing: false });
  assert.deepEqual(few, [{ title: "", rows: [{ name: "Negroni", about: "", facts: "", glass: null }] }]);
  assert.deepEqual(printGroups(home({ items: [item({ off_menu: true })] }), menu, "in", all).length, 1);
});

test("the page it prints says no more than that, and what people wrote can't be anything but text", () => {
  setLanguageCode("en");
  for (const style of ["classic", "plain"] as const) {
    const options = { ...PRINT_OPTIONS, style };
    const page = printDocument('<script>alert("x")</script>', printGroups(home(), menu, "in", options), options);
    assert.ok(!page.includes("<script"), page.slice(0, 300));
    assert.ok(page.includes("Fog &#38; &#60;Mist&#62;"));
    assert.ok(!page.includes("Kim"));
    assert.match(page, /<html lang="en">/);
  }
});

test("text is broken into lines between words, and inside one only when it must be", () => {
  const measure = (text: string) => text.length;
  assert.deepEqual(wrapWords(measure, "one two three", 7), ["one two", "three"]);
  assert.deepEqual(wrapWords(measure, "a Donaudampfschiff b", 8), ["a", "Donaudam", "pfschiff", "b"]);
  assert.deepEqual(wrapWords(measure, "one\n\ntwo", 9), ["one", "two"]);
  assert.deepEqual(wrapWords(measure, "", 9), []);
});

test("a file is called what the drink is, in plain letters", () => {
  assert.equal(fileName("Piña Colada (Our own)"), "pina-colada-our-own.jpg");
  assert.equal(fileName("日本"), "swizzle.jpg");
});
