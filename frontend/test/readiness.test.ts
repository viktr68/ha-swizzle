// How what the server worked out (SPEC §5) is put into words. Run: npm test.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { Bar, Item, Match, Matches, SwizzleData } from "../src/api.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { ALL, Catalog } from "../src/model.ts";
import { Readiness } from "../src/readiness.ts";
import { Cookbook, strongOrLight } from "../src/recipes.ts";
import { builtin, dataWith } from "./fixtures.ts";

beforeEach(() => void setLanguageCode("en"));

const bar = (id: string, name: string, away = false): Bar => ({ id, name, icon: null, away, notes: null }) as Bar;
const item = (id: string, ingredient_id: string, bar_id: string | null, label: string | null = null): Item => ({ id, ingredient_id, bar_id, label, producer: null, glass: null, status: "have" }) as Item;
const match = (more: Partial<Match> = {}): Match => ({ state: "ready", buy: [], fetch: [], lines: [], garnish: [], ...more });

const BARS = [bar("a", "Cabinet"), bar("b", "Cellar")];
const NEGRONI = "negroni.classic";
/** Every version at every bar as `found` says, by bar and version; ready when it says nothing. */
function matches(found: Record<string, Record<string, Match>> = {}, more: Partial<Matches> = {}): Matches {
  const drinks = Object.fromEntries(builtin.drinks.map((drink) => [drink.id, builtin.versions.find((one) => one.drink_id === drink.id)!.id]));
  const bars = Object.fromEntries(BARS.map(({ id }) => [id, { versions: Object.fromEntries(builtin.versions.map((one) => [one.id, found[id]?.[one.id] ?? match()])), drinks, served: [] }]));
  return { bars, drinks: {}, buy_next: [], out: [], ...more };
}
function ready(own: Partial<SwizzleData>) {
  const data = dataWith({ bars: BARS, ...own });
  const catalog = new Catalog(builtin, data.ingredients);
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
  assert.equal(text("daiquiri.classic"), "One short: lemons · Fetch Campari from Cellar");
  assert.equal(text("sidecar.classic"), "Short by 2: lemons and cola");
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
  const names = (strong: string) => book.search("", { strong }).map((drink) => drink.id);
  assert.ok(names("light").includes("aperol_spritz") && !names("light").includes("negroni"));
  assert.ok(names("strong").includes("negroni") && !names("strong").includes("aperol_spritz"));
});
