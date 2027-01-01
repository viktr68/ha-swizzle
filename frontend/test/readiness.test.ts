// How what the server worked out (SPEC §5) is put into words. Run: npm test.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { Bar, Item, Line, Match, Matches, SwizzleData } from "../src/api.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { ALL, Catalog } from "../src/model.ts";
import { Readiness } from "../src/readiness.ts";
import { Cookbook, strongOrLight } from "../src/recipes.ts";
import { builtin, dataWith } from "./fixtures.ts";

beforeEach(() => void setLanguageCode("en"));

const bar = (id: string, name: string, away = false): Bar => ({ id, name, icon: null, away, notes: null }) as Bar;
const item = (id: string, ingredient_id: string, bar_id: string | null, label: string | null = null): Item => ({ id, ingredient_id, bar_id, label, producer: null, glass: null, photo_ids: [], status: "have" }) as Item;
const match = (more: Partial<Match> = {}): Match => ({ state: "ready", buy: [], fetch: [], swaps: [], past: [], lines: [], garnish: [], ...more });

const BARS = [bar("a", "Cabinet"), bar("b", "Cellar")];
const NEGRONI = "negroni.classic";
/** Every version at every bar as `found` says, by bar and version; ready when it says nothing. */
function matches(found: Record<string, Record<string, Match>> = {}, more: Partial<Matches> = {}): Matches {
  const drinks = Object.fromEntries(builtin.drinks.map((drink) => [drink.id, builtin.versions.find((one) => one.drink_id === drink.id)!.id]));
  const bars = Object.fromEntries(BARS.map(({ id }) => [id, { versions: Object.fromEntries(builtin.versions.map((one) => [one.id, found[id]?.[one.id] ?? match()])), drinks, served: [], first: [], bottled: [] }]));
  return { bars, drinks: {}, buy_next: [], out: [], ...more };
}
function ready(own: Partial<SwizzleData>) {
  const data = dataWith({ bars: BARS, ...own });
  const catalog = new Catalog(builtin, data.ingredients, data.ingredient_overrides);
  const book = new Cookbook(builtin, data, catalog);
  return { ready: new Readiness(data, catalog, book), book };
}
const CAMPARI = match({ state: "fetch", fetch: [{ ingredient_id: "campari", item_id: "c", bar_id: "b" }] });

test("a version is said to be ready, to need a fetch, or to be short", () => {
  const short = match({ state: "short", buy: ["lemon"], fetch: CAMPARI.fetch });
  const two = match({ state: "short", buy: ["lemon", "cola"] });
  const one = ready({ items: [item("c", "campari", "b")], matches: matches({ a: { [NEGRONI]: CAMPARI, "daiquiri.classic": short, "sidecar.classic": two } }) }).ready;
  const text = (id: string) => one.text(one.version(id, "a"), "a");
  assert.equal(text("americano.classic"), "Ready");
  assert.equal(text(NEGRONI), "Fetch Campari from Cellar");
  assert.equal(text("daiquiri.classic"), "Missing: lemons · Fetch Campari from Cellar");
  assert.equal(text("sidecar.classic"), "Missing 2: lemons and cola");
  setLanguageCode("sv");
  assert.equal(text(NEGRONI), "Hämta Campari från Cellar");
});

test("over all bars, a version is what it is at its best bar, and says where", () => {
  const one = ready({ items: [item("c", "campari", "b")], matches: matches({ a: { [NEGRONI]: CAMPARI } }) }).ready;
  const at = (id: string) => one.version(id, ALL);
  assert.equal(at(NEGRONI).match.state, "ready");
  assert.equal(one.text(at(NEGRONI), ALL), "Ready at Cellar");
  assert.equal(one.text(at("americano.classic"), ALL), "Ready at Cabinet and Cellar");
  const both = ready({ items: [item("c", "campari", "b")], matches: matches({ a: { [NEGRONI]: CAMPARI }, b: { [NEGRONI]: match({ state: "short", buy: ["lemon"] }) } }) }).ready;
  assert.equal(both.text(both.version(NEGRONI, ALL), ALL), "At Cabinet: fetch Campari from Cellar");
});

test("things to fetch are listed bar by bar, by the name on the label when there is one", () => {
  const fetch = [{ ingredient_id: "gin", item_id: "g", bar_id: "b" }, { ingredient_id: "campari", item_id: "c", bar_id: "b" }, { ingredient_id: "sugar", item_id: null, bar_id: "a" }];
  const one = ready({ items: [item("g", "london_dry_gin", "b", "Tanqueray"), item("c", "campari", "b")], matches: matches({ a: { [NEGRONI]: match({ state: "fetch", fetch }) } }) }).ready;
  assert.equal(one.text(one.version(NEGRONI, "a"), "a"), "Fetch Tanqueray and Campari from Cellar, sugar from Cabinet");
});

test("a line of a recipe says what is missing, elsewhere, another bottle, or made here", () => {
  const { ready: one } = ready({ items: [item("g", "london_dry_gin", "a", "Tanqueray"), item("l", "lemon", "b")], matches: matches() });
  assert.equal(one.line({ how: "missing", buy: "campari" }, "campari"), "not at home");
  assert.equal(one.line({ how: "missing", buy: "lemon" }, "lemon_juice"), "not at home: buy lemons");
  assert.equal(one.line({ how: "other_bottle", item_id: "g" }, "gin"), "with Tanqueray instead");
  assert.equal(one.line({ how: "made", made: "lemon_juice" }, "lemon_juice"), "squeeze lemons");
  assert.equal(one.line({ how: "made", made: "rich_simple_syrup" }, "rich_simple_syrup"), "make it: two parts sugar to one part water");
  assert.equal(one.line({ how: "fetch", fetch: [{ ingredient_id: "lemon", item_id: "l", bar_id: "b" }], made: "lemon_juice" }, "lemon_juice"), "lemons from Cellar · squeeze lemons");
});

test("a swap is always named, also beside what is short or elsewhere", () => {
  const swaps = [{ for: "rye_whiskey", use: "bourbon" }];
  const old = match({ state: "swap", swaps });
  const one = ready({ items: [item("c", "campari", "b"), item("b", "bourbon", "a", "Old Smith")], matches: matches({ a: { [NEGRONI]: old, "daiquiri.classic": match({ state: "short", buy: ["lemon"], swaps }) } }) }).ready;
  assert.equal(one.text(one.version(NEGRONI, "a"), "a"), "With a swap: bourbon for rye whiskey");
  assert.equal(one.text(one.version("daiquiri.classic", "a"), "a"), "Missing: lemons · With a swap: bourbon for rye whiskey");
  const both = ready({ matches: matches({ a: { [NEGRONI]: old }, b: { [NEGRONI]: old } }) }).ready;
  assert.equal(both.text(both.version(NEGRONI, ALL), ALL), "At Cabinet, with a swap: bourbon for rye whiskey");
  assert.equal(one.line({ how: "swap", use: "bourbon", item_id: "b", made: null, fetch: [] }, "rye_whiskey"), "swapped for bourbon (Old Smith)");
  assert.equal(one.line({ how: "swap", use: "lime_juice", item_id: null, made: "lime_juice", fetch: [] }, "lemon_juice"), "swapped for lime juice · squeeze limes");
  assert.equal(one.line({ how: "swap", use: "campari", item_id: "c", made: null, fetch: [{ ingredient_id: "campari", item_id: "c", bar_id: "b" }] }, "aperol"), "swapped for Campari · Campari from Cellar");
});

test("what is past its best is named with why, and what to use first is there once", () => {
  const items = [{ ...item("v", "sweet_vermouth", null), opened_on: "2020-01-01" }, { ...item("l", "lime", "a"), bought_on: "2020-01-01" }] as Item[];
  const fresh = { v: { days: 60, from: "opened", until: "2020-03-01", why: "opened", state: "past" }, l: { days: 14, from: "bought", until: "2020-01-15", why: "bought", state: "close" } } as SwizzleData["fresh"];
  const all = matches();
  const drink = (version_id: string, state: "ready" | "fetch") => ({ drink_id: version_id.split(".")[0], version_id, state });
  all.bars.a.first = [{ item_id: "l", drinks: [drink("daiquiri.classic", "ready")] }, { item_id: "v", drinks: [drink(NEGRONI, "ready")] }];
  all.bars.b.first = [{ item_id: "v", drinks: [drink(NEGRONI, "ready"), drink("americano.classic", "ready")] }];
  const one = ready({ items, fresh, matches: all }).ready;
  assert.match(one.past(["v", "l"]), /^Past its best: sweet vermouth, opened \d+ years ago; limes, bought \d+ years ago$/);
  assert.equal(one.past([]), "");
  assert.deepEqual(one.first(ALL).map(({ item: { id }, drinks }) => [id, ...drinks.map((found) => found.version.drink_id)]), [["l", "daiquiri"], ["v", "negroni", "americano"]]);
  assert.deepEqual(one.first("b").map((two) => two.item.id), ["v"]);
});

test("everything that can be made from something says how, in both languages", () => {
  const { ready: one } = ready({ matches: matches() });
  const made = builtin.ingredients.filter((ingredient) => ingredient.from);
  assert.ok(made.length > 8);
  for (const code of ["en", "sv"] as const) {
    setLanguageCode(code);
    for (const { id } of made) assert.doesNotMatch(one.line({ how: "made", made: id }, id), /[{}]|made\.|undefined/, id);
  }
});

test("what is served as it is: here first, then tap water, then what has to be fetched", () => {
  const served = (bars: Record<string, Matches["bars"][string]["served"]>) => {
    const all = matches();
    for (const [id, list] of Object.entries(bars)) all.bars[id].served = list;
    return ready({ items: [item("t", "tonic_water", "a"), item("k", "cola", "b"), item("w", "chardonnay", "a", "House white")], matches: all }).ready;
  };
  const one = served({
    a: [{ group: "soft", item_id: null, state: "ready", bar_id: null }, { group: "soft", item_id: "k", state: "fetch", bar_id: "b" }, { group: "soft", item_id: "t", state: "ready", bar_id: "a" }, { group: "wine", item_id: "w", state: "ready", bar_id: "a" }],
    b: [{ group: "soft", item_id: null, state: "ready", bar_id: null }, { group: "soft", item_id: "k", state: "ready", bar_id: "b" }, { group: "soft", item_id: "t", state: "fetch", bar_id: "a" }, { group: "wine", item_id: "w", state: "fetch", bar_id: "a" }],
  });
  const text = (choice: string) => one.served(choice).map(({ group, items }) => [group, ...items.map(({ name, about }) => (about ? `${name}: ${about}` : name))]);
  assert.deepEqual(text("a"), [["wine", "House white: Chardonnay"], ["soft", "Tonic water", "A glass of water", "Cola: fetch from Cellar"]]);
  // Over all bars nothing is to be fetched: each says where it is, and water is everywhere.
  assert.deepEqual(text(ALL), [["wine", "House white: Chardonnay · Cabinet"], ["soft", "Cola: Cellar", "Tonic water: Cabinet", "A glass of water"]]);
});

test("a bar that is put away makes nothing, so the first one in use is looked at", () => {
  const { ready: one } = ready({ bars: [...BARS, bar("p", "Patio", true)], matches: matches() });
  assert.equal(one.pick("p"), "a");
  assert.equal(one.pick("b"), "b");
  assert.equal(one.pick(ALL), ALL);
  assert.equal(one.pick(null), "a");
});

test("only what is still to be made is wanted", () => {
  const want = { text: null, note: null, created_by: null };
  const { ready: one } = ready({ matches: matches(), wants: [{ ...want, id: "1", drink_id: "negroni", done_on: null }, { ...want, id: "2", drink_id: "sidecar", done_on: "2026-01-01" }] });
  assert.equal(one.want("negroni")?.id, "1");
  assert.equal(one.want("sidecar"), undefined);
});

test("strong or light: a spritz and a highball are light, a Negroni and a sour are strong", () => {
  const { book } = ready({ matches: matches() });
  const of = (id: string) => strongOrLight(book.drink(id)!.house, book);
  assert.deepEqual(["aperol_spritz", "gin_and_tonic", "negroni", "daiquiri"].map(of), ["light", "light", "strong", "strong"]);
  const names = (strong: string) => book.search("", { strong }).map(({ drink }) => drink.id);
  assert.ok(names("light").includes("aperol_spritz") && !names("light").includes("negroni"));
  assert.ok(names("strong").includes("negroni") && !names("strong").includes("aperol_spritz"));
});

test("a line names the bottles at the bar that it can be poured from, those to take first at the top", () => {
  const line = (ingredient_id: string, more: Partial<Line> = {}): Line => ({ ingredient_id, amount: 60, unit: "ml", how: null, optional: false, item_id: null, note: null, ...more });
  const items = [
    item("old", "bourbon", "a", "Old Smith"), item("mill", "bourbon", null, "Mill Creek"), item("low", "bourbon", "a", "Last Drop"), item("out", "bourbon", "a", "Gone"),
    item("best", "bourbon", "a", "Sunday Best"), item("far", "bourbon", "b", "Far Away"), item("rye", "rye_whiskey", "a", "Rye Field"), item("same", "bourbon", null, "Old Smith"),
    item("little", "bourbon", "a", "A Sip"), item("lemon", "lemon", "a"), item("gin", "london_dry_gin", "a"),
  ].map((one) => ({ ...one, spares: 0, remaining_ml: null, size_ml: null, unmixed: one.id === "best", ...(one.id === "low" && { status: "low" }), ...(one.id === "out" && { status: "out" }), ...(one.id === "little" && { size_ml: 700, remaining_ml: 20 }) })) as Item[];
  const { ready: one } = ready({ items, matches: matches() });
  const ids = (...asked: Parameters<Readiness["bottles"]>) => one.bottles(...asked).map(({ id }) => id);
  assert.deepEqual(ids(line("bourbon"), null, "a"), ["old", "low", "mill"]);
  assert.deepEqual(ids(line("whiskey"), null, "a"), ["old", "rye", "low", "mill"]);
  assert.deepEqual(ids(line("bourbon", { amount: 15 }), null, "a"), ["old", "little", "low", "mill"]);
  assert.deepEqual(ids(line("bourbon"), null, "b"), ["far", "mill", "same"]);
  // What says no more than the recipe is left out, and so is what the line says itself.
  assert.deepEqual(ids(line("lemon"), null, "a"), []);
  assert.deepEqual(ids(line("gin"), null, "a"), ["gin"]);
  assert.deepEqual(ids(line("bourbon", { item_id: "old" }), null, "a"), []);
  assert.deepEqual(ids(line("rye_whiskey"), { how: "swap", use: "bourbon", item_id: "old", made: null, fetch: [] }, "a"), ["old", "low", "mill"]);
  assert.deepEqual(ids(line("gin"), { how: "other_bottle", item_id: "gin" }, "a"), []);
  assert.deepEqual(ids(line("bourbon"), { how: "missing", buy: "bourbon" }, "a"), []);
  // What is there but kept out of drinks is said where it would have been missed.
  const kept = (...asked: Parameters<Readiness["keptOut"]>) => one.keptOut(...asked).map(({ id }) => id);
  assert.deepEqual(kept(line("whiskey"), { how: "missing", buy: "whiskey" }, "a"), ["best"]);
  assert.deepEqual(kept(line("whiskey"), null, "a"), []);
});
