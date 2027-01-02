// Drinks, versions, what differs between them, and the steps (SPEC §4). Run: npm test.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Item, Line, RawVersion, SwizzleData } from "../src/api.ts";
import { below, BOX, outline, paths, SHAPES } from "../src/glasses.ts";
import { en } from "../src/i18n/en/index.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { CODES } from "../src/i18n/languages.ts";
import { Catalog } from "../src/model.ts";
import { HOWTO_OF, HOWTOS } from "../src/howto.ts";
import { Cookbook, differences, guided, lineText, placeName, steps, strength, strengthText, tools, TOOLS, type Hit } from "../src/recipes.ts";
import { builtin, dataWith } from "./fixtures.ts";

beforeEach(() => void setLanguageCode("en"));

const book = (own: Partial<SwizzleData> = {}) => {
  const data = dataWith(own);
  return new Cookbook(builtin, data, new Catalog(builtin, data.ingredients));
};
const line = (ingredient_id: string, amount: number | null = 30, more: Partial<Line> = {}): Line => ({ ingredient_id, amount, unit: "ml", how: null, optional: false, item_id: null, note: null, ...more });
const classic = (id: string) => builtin.versions.find((one) => one.id === `${id}.classic`)!;
const mine = (of: string, more: Partial<RawVersion> = {}): RawVersion => ({ ...classic(of), id: "mine", name: "Mine", source: null, based_on: `${of}.classic`, created_by: "u1", ...more });
const changes = (of: string, more: Partial<RawVersion>, own: Partial<SwizzleData> = {}, measure: "ml" | "oz" = "ml") => {
  const b = book({ versions: [mine(of, more)], ...own });
  return differences(b.version(`${of}.classic`)!, b.version("mine")!, b, measure);
};
const names = (drinks: { name: string }[]) => drinks.map((one) => one.name);
const hits = (found: Hit[]) => found.map(({ drink }) => drink.name);

test("every built-in drink and word has a text", () => {
  const b = book();
  assert.equal(b.drinks.length, 255);
  for (const drink of b.drinks) {
    assert.notEqual(drink.name, drink.id);
    for (const version of drink.versions) assert.ok(version.name !== classic("negroni").name && version.source!.length > 5);
  }
  const { lists } = builtin;
  const listed: [string[], object][] = [
    [lists.families, en.family], [lists.occasions, en.occasion], [lists.methods, en.method], [lists.ice, en.ice], [[...lists.units, "g"], en.unit], [[...lists.units, "g"], en.unitName], [["none", ...lists.hows], en.how],
  ];
  for (const [ids, texts] of listed) assert.deepEqual(Object.keys(texts).sort(), [...ids].sort());
});

test("the house version comes first: the one picked, else the first", () => {
  const versions = [mine("negroni")];
  assert.deepEqual(names(book({ versions }).drink("negroni")!.versions), ["Classic", "Mine"]);
  const chosen = book({ versions, drink_overrides: [{ id: "negroni", house_version_id: "mine" }], people: { u1: "Kim" } }).drink("negroni")!;
  assert.deepEqual(names(chosen.versions), ["Mine", "Classic"]);
  assert.equal(chosen.house.by, "Kim");
  // A pick that is gone falls back.
  assert.equal(book({ drink_overrides: [{ id: "negroni", house_version_id: "gone" }] }).drink("negroni")!.house.name, "Classic");
});

test("a version without a photo borrows the classic's, else the drink's own", () => {
  const versions = [mine("negroni")];
  const drinks = (photo_ids: string[]) => [{ id: "negroni", photo_ids }];
  const lent = (own: Partial<SwizzleData>, id = "mine") => {
    const b = book({ versions, ...own });
    const found = b.borrowed(b.version(id)!);
    return found && [found.id, found.of?.id ?? null];
  };
  const classics = [{ id: "negroni.classic", photo_ids: ["c1", "c2"] }];
  assert.equal(lent({}), undefined);
  assert.deepEqual(lent({ version_overrides: classics, drink_overrides: drinks(["d1"]) }), ["c1", "negroni.classic"]);
  // The classic is the built-in one, also when another is the house version.
  assert.deepEqual(lent({ version_overrides: classics, drink_overrides: [{ id: "negroni", house_version_id: "mine" }] }), ["c1", "negroni.classic"]);
  // Once the classic's photos are removed, the drink's own; the classic borrows that one too.
  assert.deepEqual(lent({ version_overrides: [], drink_overrides: drinks(["d1"]) }), ["d1", null]);
  assert.deepEqual(lent({ drink_overrides: drinks(["d1"]) }, "negroni.classic"), ["d1", null]);
  // A photo of its own replaces the borrowed one, and without it that comes back.
  assert.equal(lent({ versions: [mine("negroni", { photo_ids: ["m1"] })], version_overrides: classics }), undefined);
  assert.deepEqual(lent({ versions: [mine("negroni", { photo_ids: [] })], version_overrides: classics }), ["c1", "negroni.classic"]);
  assert.equal(lent({ version_overrides: classics }, "negroni.classic"), undefined);
});

test("a list shows the photo of the version it means, and for the house version the drink's after that", () => {
  const cover = (own: Partial<SwizzleData>, version?: string) => {
    const b = book({ versions: [mine("negroni", { photo_ids: ["m1"] })], ...own });
    return b.cover(b.drink("negroni")!, version ? b.version(version) : undefined);
  };
  const version_overrides = [{ id: "negroni.classic", photo_ids: ["c1"] }];
  const drink = [{ id: "negroni", photo_ids: ["d1"] }];
  assert.equal(cover({}), undefined);
  assert.equal(cover({ version_overrides }), "c1");
  assert.equal(cover({ drink_overrides: drink }), "d1");
  assert.equal(cover({ version_overrides, drink_overrides: drink }), "c1");
  // Meant is a version that isn't the house version, such as the only one that can be made.
  assert.equal(cover({ version_overrides, drink_overrides: drink }, "mine"), "m1");
  assert.equal(cover({ drink_overrides: [{ id: "negroni", house_version_id: "mine" }] }), "m1");
});

test("the large picture on a drink's page is the one a list shows, and says whose it is", () => {
  const lead = (own: Partial<SwizzleData>, version = "negroni.classic", drink = "negroni") => {
    const b = book({ versions: [mine("negroni")], ...own });
    const [of, which] = [b.drink(drink)!, b.version(version)!];
    const found = b.lead(of, which);
    assert.equal(found?.id, b.cover(of, which));
    return found && [found.id, found.own ?? (found.borrowed!.of?.id ?? null)];
  };
  const version_overrides = [{ id: "negroni.classic", photo_ids: ["c1", "c2"] }];
  const drink_overrides = [{ id: "negroni", photo_ids: ["d1"] }];
  assert.equal(lead({}), undefined);
  assert.deepEqual(lead({ version_overrides }), ["c1", "version"]);
  // A photo of the house version shows there, also when the drink has one. The drink's is deleted from the drink.
  assert.deepEqual(lead({ version_overrides, drink_overrides }), ["c1", "version"]);
  assert.deepEqual(lead({ drink_overrides }), ["d1", "drink"]);
  // Without its own, the house version shows the drink's before the classic's.
  const house = [{ id: "negroni", house_version_id: "mine", photo_ids: ["d1"] }];
  assert.deepEqual(lead({ version_overrides, drink_overrides: house }, "mine"), ["d1", "drink"]);
  assert.deepEqual(lead({ version_overrides, drink_overrides }, "mine"), ["c1", "negroni.classic"]);
  assert.deepEqual(lead({ drink_overrides }, "mine"), ["d1", null]);
  assert.deepEqual(lead({ versions: [mine("negroni", { photo_ids: ["m1"] })], version_overrides, drink_overrides }, "mine"), ["m1", "version"]);
});

test("in a drink of one's own the first version lends its photo, and is no less one's own", () => {
  const own = { id: "own", name: "Porch", aliases: [], families: [], occasions: [], riff_of: null, house_version_id: "two", photo_ids: ["d1"] };
  const of = (id: string, photo_ids: string[] = []) => mine("negroni", { id, name: id, drink_id: "own", based_on: null, photo_ids });
  let b = book({ drinks: [own], versions: [of("one", ["p1"]), of("two")] });
  assert.deepEqual([b.borrowed(b.version("two")!)?.id, b.borrowed(b.version("two")!)?.of?.id], ["p1", "one"]);
  assert.equal(b.version("one")!.builtin, false);
  // Deleted, the next one is the first.
  b = book({ drinks: [own], versions: [of("two"), of("three")] });
  assert.deepEqual(b.borrowed(b.version("three")!), { id: "d1", of: null });
});

test("every version that fits the filters is there by itself, a drink's house version first", () => {
  const grand = mine("old_fashioned", { id: "grand", name: "Grand Old Fashioned", lines: [line("cognac_orange_liqueur"), line("bourbon")] });
  const of = (b: Cookbook, filter = {}) => b.each(filter).filter(({ drink }) => drink.id === "old_fashioned").map(({ version }) => version.id);
  const b = book({ versions: [grand], favourites: ["grand"] });
  assert.deepEqual(of(b), ["old_fashioned.classic", "old_fashioned.with_mix", "grand"]);
  assert.deepEqual(of(b, { favourite: true }), ["grand"]);
  assert.deepEqual(of(b, { family: "tiki" }), []);
  assert.equal(of(book({ versions: [grand], drink_overrides: [{ id: "old_fashioned", house_version_id: "grand" }] }))[0], "grand");
  assert.deepEqual(of(book({ versions: [grand], drink_overrides: [{ id: "old_fashioned", hidden: true }] })), []);
  assert.equal(b.each().length, b.drinks.flatMap((drink) => drink.versions).length);
});

test("a version is found by its own name, and all of them by the drink's", () => {
  const grand = mine("old_fashioned", { id: "grand", name: "Grand Old Fashioned", lines: [line("cognac_orange_liqueur"), line("bourbon")] });
  const b = book({ versions: [grand, mine("negroni", { name: "Less sweet" })] });
  const found = (typed: string, filters = {}) => b.search(typed, filters).map(({ version }) => version!.id);
  assert.deepEqual(found("grand old"), ["grand"]);
  assert.deepEqual(found("less"), ["mine"]);
  assert.deepEqual(found("negroni less"), ["mine"]);
  // The drink's name finds them all, the house version first, and together.
  assert.deepEqual(found("old fashioned").slice(0, 3), ["old_fashioned.classic", "old_fashioned.with_mix", "grand"]);
  assert.deepEqual(found("negroni").slice(0, 2), ["negroni.classic", "mine"]);
  assert.equal(book({ versions: [grand], drink_overrides: [{ id: "old_fashioned", house_version_id: "grand" }] }).search("old fashioned")[0].version!.id, "grand");
  // By what is in it, only those that have it.
  assert.ok(found("cognac orange").includes("grand") && !found("cognac orange").includes("old_fashioned.classic"));
  // A built-in one too.
  assert.deepEqual(found("fifty fifty"), ["dry_martini.fifty_fifty"]);
  // Nearly every drink has one called "Classic", so that alone finds none.
  assert.deepEqual(found("classic"), []);
  assert.equal(found("negroni classic")[0], "negroni.classic");
  // A filter on what is in it is for the version, and a hidden drink's stay hidden.
  assert.deepEqual(found("grand", { spirit: "gin" }), []);
  assert.deepEqual(book({ versions: [grand], drink_overrides: [{ id: "old_fashioned", hidden: true }] }).search("grand old"), []);
  // With nothing typed it is a list of drinks, and no version is meant.
  assert.ok(b.search("").length === 255 && b.search("").every((one) => !one.version));
});

test("a brand or a bottle finds what it can go in", () => {
  const bottle = (ingredient_id: string, more: Partial<Item>) => ({ id: more.label ?? "x", ingredient_id, bar_id: null, label: null, producer: null, ...more }) as Item;
  const b = book({ items: [bottle("blanco_tequila", { label: "Patrón Silver" }), bottle("bourbon", { label: "Small Batch", producer: "Calumet Farm" })] });
  const found = (typed: string, on = b, filter = {}) => on.withBrand(typed, filter, on.search(typed, filter)).map(({ brand, hits }) => [brand.name, brand.ingredient_id, hits.map(({ version }) => version!.id)] as const);
  // A well-known name, and what it is.
  assert.deepEqual(b.search("grand marnier"), []);
  const [[name, is, drinks]] = found("Grand Marnier");
  assert.deepEqual([name, is, drinks.includes("b_52.classic"), drinks.includes("negroni.classic")], ["Grand Marnier", "cognac_orange_liqueur", true, false]);
  // The user's own bottle goes for what it is and all above it, and instead of the well-known name for the same.
  const [mine, ...rest] = found("patron");
  assert.deepEqual([mine[0], rest.length], ["Patrón Silver", 0]);
  assert.ok(mine[2].includes("margarita.classic") && !mine[2].includes("daiquiri.classic"));
  assert.deepEqual(found("patron", book())[0].slice(0, 2), ["Patrón", "tequila"]);
  assert.ok(found("calumet")[0][2].includes("old_fashioned.classic"));
  // One that is kept out of drinks can go in none, nor does the well-known name for it answer instead.
  const best = book({ items: [bottle("blanco_tequila", { label: "Patrón Silver", unmixed: true })] });
  assert.deepEqual(found("patron", best), []);
  // A flavoured one is only what it says: no plain rum drinks for a spiced rum.
  assert.ok(!(found("captain morgan")[0]?.[2] ?? []).includes("daiquiri.classic"));
  // Not what the search has already, no more than three, and nothing for a letter or two.
  assert.ok(!found("martini").some(([, , some]) => some.includes("dry_martini.classic")));
  assert.ok(found("mar").length <= 3);
  assert.deepEqual([found("gr"), found("xyzzy"), found("")], [[], [], []]);
  // The filters go for these too.
  assert.deepEqual(found("patron", b, { spirit: "gin" })[0][2], ["long_island_iced_tea.classic"]);
});

test("a drink is found by its name, another name, or what is in it", () => {
  const b = book({ drink_overrides: [{ id: "sidecar", hidden: true }] });
  assert.equal(hits(b.search("martini"))[0], "Dry Martini");
  assert.equal(hits(b.search("g&t"))[0], "Gin and Tonic");
  assert.deepEqual(b.search("&"), []);
  assert.ok(hits(b.search("campari")).includes("Negroni"));
  assert.equal(hits(b.search("pina"))[0], "Piña Colada");
  assert.deepEqual(b.search("sidecar"), []);
  assert.equal(b.search("").length, 254);
  const without = hits(b.search("", { family: "non_alcoholic" }));
  assert.ok(without.length === 17 && without.includes("Virgin Mojito") && !without.includes("Mojito"), String(without));
  assert.equal(hits(b.search("bucks fizz"))[0], "Mimosa");
  assert.equal(hits(b.search("porto tonico"))[0], "White Port and Tonic");
  assert.equal(hits(b.search("jager bomb"))[0], "Jägerbomb");
  const cognac = hits(b.search("", { spirit: "brandy" }));
  assert.ok(cognac.includes("Sazerac") && !cognac.includes("Negroni"));
  setLanguageCode("sv");
  assert.deepEqual(hits(book().search("gin and tonic")), ["Gin och tonic"]);
});

test("a welcome drink is an occasion, not a family: it has both, and a filter of its own", () => {
  const b = book({ drinks: [{ id: "own", name: "Door Opener", aliases: [], families: ["sour"], occasions: ["welcome"], riff_of: null }], versions: [mine("negroni", { drink_id: "own", based_on: null })] });
  const welcome = hits(b.search("", { occasion: "welcome" }));
  assert.equal(welcome.length, 37);
  for (const name of ["Bellini", "Glögg", "Virgin Bellini", "Door Opener"]) assert.ok(welcome.includes(name), name);
  assert.ok(!welcome.includes("Negroni") && !welcome.includes("Jägerbomb"));
  assert.deepEqual(b.drink("bellini")!.families, ["spritz"]);
  assert.deepEqual(hits(b.search("", { occasion: "welcome", family: "non_alcoholic" })), ["Fruit Punch", "Virgin Bellini", "Virgin Glögg", "Virgin Hugo"]);
  assert.deepEqual(hits(b.search("", { occasion: "welcome", family: "shot" })), []);
  // Every occasion is a filter that finds something, and none finds everything.
  for (const one of b.lists.occasions) {
    const found = hits(b.search("", { occasion: one })).length;
    assert.ok(found >= 5 && found < 50, `${one}: ${found}`);
  }
  assert.ok(hits(b.search("", { occasion: "brunch", family: "non_alcoholic" })).includes("Virgin Mary"));
  // What the household says of a built-in drink takes the place of what it came with, also when that is nothing.
  const said = book({ drink_overrides: [{ id: "negroni", occasions: ["winter"] }, { id: "irish_coffee", occasions: [] }, { id: "bellini", hidden: false }] });
  assert.ok(hits(said.search("", { occasion: "winter" })).includes("Negroni") && !hits(said.search("", { occasion: "before_dinner" })).includes("Negroni"));
  assert.ok(!hits(said.search("", { occasion: "winter" })).includes("Irish Coffee"));
  assert.deepEqual(said.drink("bellini")!.occasions, ["welcome", "brunch"]);
  // A drink stored before occasions has none.
  const old = book({ drinks: [{ id: "old", name: "Old", aliases: [], families: [], riff_of: null } as never], versions: [mine("negroni", { drink_id: "old", based_on: null })] });
  assert.deepEqual(old.drink("old")!.occasions, []);
  setLanguageCode("sv");
  assert.equal(hits(book().search("välkomst")).length, 0);
  assert.ok(hits(book().search("", { occasion: "welcome" })).includes("Fruktbål"));
});

test("drinks can be picked by the country or the part of the world they are from", () => {
  const b = book({ drink_overrides: [{ id: "mimosa", origins: ["FR"] }, { id: "kir", origins: [] }] });
  const from = (origin: string) => hits(b.search("", { origin }));
  assert.deepEqual(from("PE"), ["Algarrobina Cocktail", "Chicha Sour", "Chilcano", "Pisco Sour"]);
  assert.ok(from("CL").includes("Pisco Sour") && from("CL").includes("Piscola"));
  // South America has both of them once, and what is from Brazil and Argentina.
  assert.equal(from("005").filter((one) => one === "Pisco Sour").length, 1);
  for (const name of ["Caipirinha", "Chilcano", "Piscola"]) assert.ok(from("005").includes(name), name);
  assert.ok(from("FR").includes("Mimosa") && !from("FR").includes("Kir"));
  assert.deepEqual(from("SM"), []);
  assert.ok(!hits(b.search("", { origin: "US" })).includes("White Russian"));
});

test("the browser has a name for every country and part of the world, in every language", () => {
  for (const code of ["en", ...CODES]) {
    const names = new Intl.DisplayNames([code], { type: "region", fallback: "none" });
    for (const [part, countries] of Object.entries(builtin.lists.countries)) for (const one of [part, ...countries]) assert.ok(names.of(one), `${code} ${one}`);
  }
  assert.deepEqual([placeName("150"), placeName("PE")], ["Europe", "Peru"]);
});

test("a riff knows what it is a riff of, and the other way round", () => {
  assert.deepEqual(names(book().riffs("negroni")), ["Boulevardier", "Cardinale", "Negroni Sbagliato"]);
});

// --- Differences ---

const [gin, campari, vermouth] = classic("negroni").lines;

test("amounts, swaps, additions and removals are named", () => {
  assert.deepEqual(changes("negroni", {}), []);
  assert.deepEqual(changes("negroni", { lines: [{ ...gin, amount: 45 }, campari, vermouth] }), ["Gin 30 → 45 ml"]);
  assert.deepEqual(changes("negroni", { lines: [gin, line("aperol"), vermouth] }), ["Campari → Aperol"]);
  assert.deepEqual(changes("negroni", { lines: [gin, line("aperol", 40), vermouth] }), ["Campari 30 ml → Aperol 40 ml"]);
  assert.deepEqual(changes("negroni", { lines: [gin, campari, vermouth, line("orange_bitters", 2, { unit: "dash" })] }), ["+ 2 dashes orange bitters"]);
  assert.deepEqual(changes("negroni", { lines: [gin, campari] }), ["− 30 ml sweet vermouth"]);
});

test("a swap is with something of its own sort, not with whatever is left", () => {
  // Out goes the gin, in comes soda: that is no swap.
  assert.deepEqual(changes("negroni", { lines: [campari, vermouth, line("soda_water", null, { unit: "top_up" })] }), ["− 30 ml gin", "+ soda water"]);
  // The nearest in the tree goes first.
  assert.deepEqual(changes("negroni", { lines: [line("vodka"), line("london_dry_gin"), campari, vermouth] }), ["Gin → London dry gin", "+ 30 ml vodka"]);
});

test("the order of the lines, and another unit for the same amount, are no differences", () => {
  assert.deepEqual(changes("negroni", { lines: [vermouth, { ...gin, amount: 1, unit: "oz" }, { ...campari, amount: 3, unit: "cl" }] }), []);
});

test("differences are shown in the household's measure, unless it can't show them", () => {
  assert.deepEqual(changes("negroni", { lines: [{ ...gin, amount: 45 }, campari, vermouth] }, {}, "oz"), ["Gin 1 → 1½ oz"]);
  assert.deepEqual(changes("negroni", { lines: [{ ...gin, amount: 31 }, campari, vermouth] }, {}, "oz"), ["Gin 30 → 31 ml"]);
});

test("the glass, the ice, the method and the garnish count too", () => {
  const twist = line("lemon", 1, { unit: "twist", optional: true });
  assert.deepEqual(changes("negroni", { method: "stir", glass: "other", glass_text: "Jam jar", ice: "one_large", garnish: [twist] }), [
    "Garnish: Orange ½ slice → Lemon 1 twist",
    "Method: Built in the glass → Stirred",
    "Glass: Rocks glass → Jam jar",
    "Ice: Ice cubes → One large ice cube",
  ]);
});

test("a named bottle, a comment and what may be left out count too", () => {
  const items = [{ id: "i1", ingredient_id: "gin", label: "Beefeater", vintage: null } as Item];
  assert.deepEqual(changes("negroni", { lines: [{ ...gin, item_id: "i1", note: "chilled" }, campari, { ...vermouth, optional: true }] }, { items }), [
    "Gin: chilled",
    "Gin: Beefeater",
    "Sweet vermouth: now optional",
  ]);
});

// --- How-to pages (SPEC §7.1) ---

test("a step leads to the page about it, once", () => {
  const links = (id: string, more?: Partial<RawVersion>) => {
    const b = book(more ? { versions: [mine(id, more)] } : {});
    return guided(b.version(more ? "mine" : `${id}.classic`)!, b, "ml").map(({ howto }) => howto).filter(Boolean);
  };
  assert.deepEqual(links("daiquiri"), ["shaking"]);
  assert.deepEqual(links("manhattan").slice(0, 1), ["stirring"]);
  assert.deepEqual(links("whiskey_sour", { lines: [...classic("whiskey_sour").lines.filter((one) => one.ingredient_id !== "egg_white"), line("egg_white")] })[0], "dry_shaking");
  assert.deepEqual(links("negroni", { garnish: [line("orange", 1, { unit: "twist" })] }), ["twist"]);
  assert.ok(links("margarita").includes("rim"));
  assert.ok(links("b_52").includes("layering"));
  assert.ok(links("mojito").includes("muddling"));
  for (const version of builtin.versions) {
    const all = links(version.drink_id);
    assert.equal(new Set(all).size, all.length, version.id);
  }
});

test("every how-to page has its name, its four steps and a tip", () => {
  const keys = HOWTOS.flatMap((id) => ["", "_why", "_1", "_2", "_3", "_4", "_tip"].map((end) => id + end));
  assert.deepEqual(Object.keys(en.howto).sort(), [...keys, "title", "about", "tip", "gone"].sort());
  assert.deepEqual([...new Set(Object.values(HOWTO_OF))].sort(), HOWTOS.filter((id) => id !== "twist" && id !== "measuring").sort());
});

// --- Steps ---

const how = (id: string, own?: RawVersion, times = 1) => {
  const b = book(own ? { versions: [own] } : {});
  return steps(b.version(own?.id ?? `${id}.classic`)!, b, "ml", times);
};

test("built, stirred, shaken and blended drinks read as a recipe", () => {
  assert.deepEqual(how("negroni"), ["Pour gin, Campari, and sweet vermouth into the glass.", "Fill the glass with ice.", "Stir gently.", "Garnish with ½ orange slice."]);
  assert.deepEqual(how("daiquiri"), ["Chill the glass.", "Shake white rum, lime juice, and sugar with ice until the shaker is cold.", "Strain into the glass."]);
  assert.deepEqual(how("sazerac"), [
    "Chill the glass.",
    "Rinse the glass with absinthe and pour out what is left.",
    "Muddle sugar cube and Peychaud's bitters in the mixing glass.",
    "Stir cognac with ice until cold.",
    "Strain into the glass.",
    "Garnish with 1 lemon twist.",
  ]);
  assert.deepEqual(how("pina_colada").slice(0, 2), ["Blend white rum, cream of coconut, and pineapple juice with ice until smooth.", "Pour into the glass."]);
});

test("bubbles are never shaken, and egg white is shaken twice", () => {
  const french = how("french_75");
  assert.ok(french[1].startsWith("Shake gin, lemon juice, and simple syrup"));
  assert.equal(french[3], "Top up with sparkling wine.");
  assert.deepEqual(how("whiskey_sour").slice(0, 2), ["Shake bourbon, lemon juice, simple syrup, and egg white (optional) hard without ice.", "Add ice and shake again until the shaker is cold."]);
  for (const version of builtin.versions) {
    const text = how(version.drink_id, { ...version, id: "mine" });
    assert.ok(text.length >= 2, version.id);
    assert.ok(!text.some((step) => /undefined|\{|_|make\./.test(step)), `${version.id}: ${text.join(" ")}`);
    assert.ok(!text.some((step) => /^(Shake|Stir|Blend).*(soda|cola|tonic|ginger ale|ginger beer|prosecco|sparkling)/.test(step)), version.id);
  }
});

test("every ingredient is in the steps once", () => {
  const b = book();
  for (const drink of b.drinks) {
    for (const version of drink.versions) {
      const all = steps(version, b, "ml").join(" ").toLowerCase();
      for (const { ingredient_id: id } of [...version.lines, ...version.garnish]) {
        assert.ok(all.includes(b.catalog.one(id).toLowerCase()) || all.includes(b.catalog.name(id).toLowerCase()), `${version.id}: ${id}`);
      }
    }
  }
});

test("hot drinks warm the glass, floats go last, and a rim comes first", () => {
  const coffee = how("irish_coffee");
  assert.equal(coffee[0], "Warm the glass with hot water, then empty it.");
  assert.equal(coffee.at(-1), "Float cream on top: pour it slowly over the back of a spoon.");
  assert.equal(how("margarita")[1], "Moisten the rim of the glass and dip it in salt.");
  assert.ok(!how("margarita").some((step) => step.startsWith("Garnish")));
});

test("a shot is layered, dropped in, or served with something beside it", () => {
  assert.deepEqual(how("b_52"), ["Chill the glass.", "Pour coffee liqueur into the glass.", "Float Irish cream and cognac orange liqueur on top: pour it slowly over the back of a spoon."]);
  assert.deepEqual(how("jagerbomb"), ["Chill the glass.", "Pour energy drink into the glass.", "Pour Jägermeister into a shot glass and drop it into the drink, glass and all."]);
  assert.deepEqual(how("boilermaker"), ["Chill the glass.", "Pour whiskey into the glass.", "Serve 330 ml beer beside it."]);
  assert.deepEqual(how("tequila_salt_lime").at(-1), "Serve 1 pinch salt and 1 lime wedge beside it.");
  assert.equal(how("boilermaker", undefined, 2).at(-1), "Serve 660 ml beer beside it.");
  // A hot shot is not poured into a chilled glass.
  assert.deepEqual(how("hot_shot"), ["Pour Galliano into the glass.", "Float coffee and cream on top: pour it slowly over the back of a spoon."]);
  // What is beside the glass is not in the drink: a Boilermaker is as strong as its whiskey.
  const b = book();
  assert.equal(Math.round(strength(b.version("boilermaker.classic")!, b)!), 40);
  assert.equal(Math.round(strength(b.version("jagerbomb.classic")!, b)!), 9);
});

test("a pot is heated and strained, a bowl is mixed, and both serve many", () => {
  assert.deepEqual(how("mulled_wine"), [
    "Heat red wine, sugar, orange, cinnamon sticks, cloves, and star anise gently in a pot until it steams. Do not let it boil.",
    "Take the pot off the heat and let it stand for a while, then strain.",
    "Serve in the glasses.",
  ]);
  assert.deepEqual(how("fruit_punch"), [
    "Mix pineapple juice and orange juice in a bowl or a jug.",
    "Add lemon-lime soda just before serving.",
    "Serve in glasses filled with ice.",
    "Garnish with 3 orange slices, 3 lemon slices, 8 strawberries, and 4 mint sprigs.",
  ]);
  assert.equal(book().version("glogg.classic")!.serves, 10);
  // Heated for one, with nothing whole in it: nothing to strain.
  const cup = mine("hot_toddy", { method: "heat", lines: [line("milk", 200), line("honey", 1, { unit: "tbsp" })], garnish: [] });
  assert.deepEqual(how("hot_toddy", cup), ["Heat milk and honey gently in a pot until it steams. Do not let it boil.", "Pour into the glass."]);
  // One drink built in the glass is still built in the glass.
  assert.ok(how("negroni", mine("negroni", { serves: 1 }))[0].endsWith("into the glass."));
  assert.equal(how("negroni", mine("negroni", { serves: 4 }))[0], "Mix gin, Campari, and sweet vermouth in a bowl or a jug.");
  setLanguageCode("sv");
  assert.equal(how("fruit_punch")[0], "Blanda ananasjuice och apelsinjuice i en bålskål eller en kanna.");
});

test("with nothing under it, the first thing with bubbles is poured, not topped up", () => {
  assert.deepEqual(how("black_velvet"), ["Chill the glass.", "Pour stout into the glass.", "Top up with sparkling wine.", "Stir gently."]);
  assert.deepEqual(how("dark_n_stormy").slice(0, 2), ["Fill the glass with ice.", "Top up with ginger beer."]);
});

test("muddling with nothing marked takes the fruit and the sugar", () => {
  const plain = classic("caipirinha").lines.map((one) => ({ ...one, how: null }));
  assert.deepEqual(how("caipirinha", mine("caipirinha", { lines: plain })).slice(0, 2), ["Muddle limes and sugar gently in the glass.", "Add cachaça."]);
});

test("more servings mean more garnish", () => {
  assert.equal(how("negroni", undefined, 4).at(-1), "Garnish with 2 orange slices.");
});

test("in Swedish the steps are Swedish", () => {
  setLanguageCode("sv");
  assert.deepEqual(how("negroni"), ["Häll gin, Campari och söt vermouth i glaset.", "Fyll glaset med is.", "Rör om försiktigt.", "Garnera med ½ skiva apelsin."]);
  assert.equal(how("sazerac").at(-1), "Garnera med 1 remsa citronskal.");
});

test("the tools follow from how it is made", () => {
  assert.deepEqual(Object.keys(en.tool).sort(), [...TOOLS].sort());
  const need = (of: string, more?: Partial<RawVersion>) => {
    const b = book(more ? { versions: [mine(of, more)] } : {});
    return tools(b.version(more ? "mine" : `${of}.classic`)!, b).join(" ");
  };
  assert.equal(need("negroni"), "bar_measure bar_spoon");
  assert.equal(need("dry_martini"), "bar_measure mixing_glass bar_spoon strainer peeler");
  assert.equal(need("margarita"), "bar_measure citrus_press shaker strainer saucer");
  assert.equal(need("pina_colada"), "bar_measure blender");
  assert.equal(need("queens_park_swizzle"), "bar_measure citrus_press muddler swizzle_stick ice_crusher");
  assert.equal(need("alexander"), "bar_measure shaker strainer grater");
  // Egg white and herbs want a finer strainer; a sugar cube that was muddled doesn't.
  assert.equal(need("whiskey_sour"), "bar_measure citrus_press shaker strainer fine_strainer");
  assert.equal(need("south_side"), "bar_measure citrus_press shaker strainer fine_strainer");
  assert.equal(need("sazerac"), "bar_measure muddler mixing_glass bar_spoon strainer peeler");
  // A pot and a bowl are measured by the cup, and a pot is strained and ladled.
  assert.equal(need("glogg"), "measuring_cup pot strainer ladle");
  assert.equal(need("fruit_punch"), "measuring_cup citrus_press bowl");
  // A float is poured over a spoon; a beer and a shot take a bar measure and nothing else.
  assert.equal(need("b_52"), "bar_measure bar_spoon");
  assert.equal(need("kopstootje"), "bar_measure");
  // One's own version gets them too, and one with nothing to measure or do needs nothing.
  assert.equal(need("negroni", { method: "stir", ice: "none" }), "bar_measure mixing_glass bar_spoon strainer");
  assert.equal(need("negroni", { lines: [line("soda_water", null, { unit: "top_up" })], garnish: [] }), "");
  for (const version of builtin.versions) assert.ok(tools(book().version(version.id)!, book()).length, version.id);
});

test("a line reads well inside a sentence", () => {
  const c = new Catalog(builtin, [{ id: "own", name: "Mormors saft", kind: "syrup" }]);
  assert.equal(lineText(line("cocktail_cherry", 1, { unit: "piece" }), c, "ml"), "1 cocktail cherry");
  assert.equal(lineText(line("coffee_beans", 3, { unit: "piece" }), c, "ml"), "3 coffee beans");
  assert.equal(lineText(line("mint", 8, { unit: "leaf" }), c, "ml"), "8 mint leaves");
  assert.equal(lineText(line("own", 20), c, "ml"), "20 ml Mormors saft");
});

// --- Strength ---

test("the strength is a fair estimate", () => {
  const b = book();
  const percent = (id: string) => strength(b.version(`${id}.classic`)!, b)!;
  assert.ok(Math.abs(percent("negroni") - 24) < 1.5, String(percent("negroni")));
  assert.ok(Math.abs(percent("dry_martini") - 31) < 3, String(percent("dry_martini")));
  assert.ok(percent("gin_and_tonic") > 7 && percent("gin_and_tonic") < 12, String(percent("gin_and_tonic")));
  for (const drink of b.drinks) for (const version of drink.versions) {
    const n = strength(version, b)!;
    if (drink.families.includes("non_alcoholic")) assert.equal(strengthText(version, b), "without alcohol");
    // The strongest is a Ti' Punch: rhum agricole with a spoon of syrup.
    // The weakest: beer with lemonade, a hot drink that is mostly water, and a soft drink with a few dashes of bitters.
    else if (["monaco", "refajo", "canelazo", "lemon_lime_and_bitters"].includes(drink.id)) assert.ok(n > 1 && n < 4, `${version.id}: ${n}`);
    else assert.ok(n > 4 && n <= 45, `${version.id}: ${n}`);
  }
});

// tests/test_strength.py holds the server to the same numbers: the panel and the actions must agree.
test("the server and the panel say the same strength", () => {
  const expected = JSON.parse(readFileSync(new URL("../../tests/fixtures/strengths.json", import.meta.url), "utf8")) as Record<string, number>;
  const b = book();
  for (const one of builtin.versions) assert.ok(Math.abs(strength(b.version(one.id)!, b)! - expected[one.id]) < 0.001, one.id);
  assert.equal(Object.keys(expected).length, builtin.versions.length);
});

test("without knowing how strong something is, nothing is said", () => {
  const b = book({ ingredients: [{ id: "moon", name: "Moonshine", kind: "spirit", parent_id: null }], versions: [mine("negroni", { lines: [line("moon")] })] });
  assert.equal(strengthText(b.version("mine")!, b), "");
});

// --- Glasses ---

test("every glass has a drawing that fits, to one scale", () => {
  assert.deepEqual(Object.keys(SHAPES).sort(), builtin.lists.glasses.map((glass) => glass.id).sort());
  for (const [id, shape] of Object.entries(SHAPES)) {
    const side = outline(shape);
    const out = shape.handle?.[2] ?? 0;
    for (const [r, y] of side) assert.ok(r >= 0 && r + out <= BOX.half && y >= 0 && y <= BOX.height, id);
    assert.ok(shape.level < shape.bowl[0][1] && shape.level > shape.bowl.at(-1)![1], `${id}: the drink stands inside it`);
    assert.equal(below(side, shape.level)[0][1], shape.level);
    assert.ok(shape.foot || shape.bowl.at(-1)![1] === 0, `${id} stands on something`);
    assert.doesNotMatch(Object.values(paths(shape)).join(), /NaN|undefined|Infinity/);
  }
  const height = (id: string) => SHAPES[id].bowl[0][1];
  assert.ok(height("shot") < height("rocks") && height("rocks") < height("highball") && height("highball") < height("wheat_beer"));
});
