// Drinks and versions made easy to show: names, search, how a version differs from another, how strong
// it is, and how to make it, step by step (SPEC §4, §7). No drawing here.

import type { Builtin, Glass, Line, Lists, Measure, RawVersion, SwizzleData } from "./api.ts";
import { HOWTO_OF, type Howto } from "./howto.ts";
import { language, nameOf, t, type Key } from "./i18n/index.ts";
import { byName, closest, finder, itemName, type Brand, type Catalog, type Ingredient } from "./model.ts";
import { studioOf } from "./studio.ts";
import { hasAmount, isMeasure, roughMl, sameAmount, showNumber, shown, type Amount } from "./units.ts";

export const OTHER = "other";

/** A version with its name and source as shown. */
export interface Version extends RawVersion {
  builtin: boolean;
  /** Who made it, when that is known. */
  by?: string;
  photo_ids: string[];
}

/** What drinks can be picked by, besides what is typed. */
export interface Filter {
  family?: string;
  occasion?: string;
  /** A country, or a part of the world (SPEC §4). */
  origin?: string;
  spirit?: string;
  strong?: string;
  favourite?: boolean;
  unmade?: boolean;
  /** One of the household's collections, by id. */
  collection?: string;
}

/** What a search found: a drink, and which version of it when something was typed or only favourites are asked for. */
export interface Hit {
  drink: Drink;
  version?: Version;
}

/**
 * A photo shown where a version has none of its own, and what it is of: another version, or the whole drink. The
 * classic can have the drink's studio picture this way (SPEC §4d), and that is of itself.
 */
export interface Borrowed {
  id: string;
  of: Version | null;
}
/** The large picture on a drink's page: one of the drink's or the version's own photos, else a borrowed one. */
export type Lead = { id: string; own: "drink" | "version"; borrowed?: undefined } | { id: string; own?: undefined; borrowed: Borrowed };

export interface Drink {
  id: string;
  name: string;
  aliases: string[];
  families: string[];
  occasions: string[];
  /** The countries it is from, by code; none when that is not well established. */
  origins: string[];
  riff_of: string | null;
  builtin: boolean;
  hidden: boolean;
  /** Left out of everything guests look at (SPEC §7b). */
  off_menu: boolean;
  photo_ids: string[];
  /** Its studio picture, as the id of a photo: for when there is no photo (SPEC §4d). */
  studio?: string;
  /** The house version first, then the built-in ones, then the household's, oldest first. */
  versions: Version[];
  house: Version;
  /** The version whose photo the others borrow: the built-in classic, else the first there is. */
  classic: Version;
}

/** A version that can use an ingredient; `asks`: what its recipe says, when that is something else. */
export interface Use {
  version: Version;
  asks?: string;
}

/** Every drink, the built-in ones and the household's, with their versions. */
export class Cookbook {
  readonly drinks: Drink[];
  readonly lists: Lists;
  readonly catalog: Catalog;
  private data: SwizzleData;
  /** The drinks somebody in the household has made. */
  private made: Set<string | null>;
  private byId = new Map<string, Drink>();
  private versions = new Map<string, Version>();
  private glasses: Map<string, Glass>;

  constructor(builtin: Builtin, data: SwizzleData, catalog: Catalog) {
    this.catalog = catalog;
    this.lists = builtin.lists;
    this.data = data;
    this.made = new Set(data.pours.map((pour) => pour.drink_id));
    this.glasses = new Map(builtin.lists.glasses.map((glass) => [glass.id, glass]));
    const overrides = new Map(data.drink_overrides.map((one) => [one.id, one]));
    const photos = new Map(data.version_overrides.map((one) => [one.id, one.photo_ids ?? []]));
    const versions: Version[] = [
      ...builtin.versions.map((raw) => ({ ...raw, name: nameOf("versions", raw.name), source: raw.source && nameOf("sources", raw.source), photo_ids: photos.get(raw.id) ?? [], builtin: true })),
      ...data.versions.map((raw) => ({ ...raw, photo_ids: raw.photo_ids ?? [], builtin: false, by: data.people[raw.created_by ?? ""] })),
    ];
    const of = new Map<string, Version[]>();
    for (const version of versions) {
      this.versions.set(version.id, version);
      of.set(version.drink_id, [...(of.get(version.drink_id) ?? []), version]);
    }
    for (const raw of [...builtin.drinks, ...data.drinks]) {
      const own = of.get(raw.id);
      if (!own) continue;
      const override = overrides.get(raw.id);
      const chosen = override?.house_version_id ?? raw.house_version_id;
      const house = own.find((version) => version.id === chosen) ?? own[0];
      this.byId.set(raw.id, {
        id: raw.id,
        name: raw.name ?? nameOf("drinks", raw.id),
        aliases: raw.aliases,
        families: raw.families,
        occasions: (raw.name == null ? override?.occasions : undefined) ?? raw.occasions ?? [],
        origins: (raw.name == null ? override?.origins : undefined) ?? raw.origins ?? [],
        riff_of: raw.riff_of,
        builtin: raw.name == null,
        hidden: override?.hidden ?? false,
        off_menu: (raw.name == null ? override?.off_menu : raw.off_menu) ?? false,
        photo_ids: (raw.name == null ? override?.photo_ids : raw.photo_ids) ?? [],
        studio: raw.name == null ? studioOf(raw) : undefined,
        versions: [house, ...own.filter((version) => version !== house)],
        house,
        classic: own[0],
      });
    }
    this.drinks = [...this.byId.values()].sort(byName);
  }

  drink(id: string | null): Drink | undefined {
    return id ? this.byId.get(id) : undefined;
  }
  version(id: string | null): Version | undefined {
    return id ? this.versions.get(id) : undefined;
  }
  /** What to show for a version without photos of its own (SPEC §4): a photo, and after those the studio picture. */
  borrowed(version: Version): Borrowed | undefined {
    const drink = this.byId.get(version.drink_id);
    if (!drink || version.photo_ids.length) return undefined;
    if (drink.classic.photo_ids.length) return { id: drink.classic.photo_ids[0], of: drink.classic };
    if (drink.photo_ids.length) return { id: drink.photo_ids[0], of: null };
    return drink.studio ? { id: drink.studio, of: drink.classic } : undefined;
  }
  /** The photo to show for a version: its own, else the borrowed one. */
  photo(version: Version): string | undefined {
    return version.photo_ids[0] ?? this.borrowed(version)?.id;
  }
  /** The one photo for a drink in a list or a menu, in the version that is meant. */
  cover(drink: Drink, version: Version = drink.house): string | undefined {
    return this.lead(drink, version)?.id;
  }
  /** `cover` large at the top of the drink's page, and whose photo it is. A borrowed one isn't removed from there. */
  lead(drink: Drink, version: Version): Lead | undefined {
    if (version.photo_ids.length) return { id: version.photo_ids[0], own: "version" };
    if (version === drink.house && drink.photo_ids.length) return { id: drink.photo_ids[0], own: "drink" };
    const borrowed = this.borrowed(version);
    return borrowed && { id: borrowed.id, borrowed };
  }
  riffs(id: string): Drink[] {
    return this.drinks.filter((drink) => drink.riff_of === id && !drink.hidden);
  }

  /** The versions of a drink that are the viewer's favourites. */
  favourites(drink: Drink): Version[] {
    return drink.versions.filter((version) => this.data.favourites.includes(version.id));
  }

  /** The spirits a drink is made on, in any of its versions, each as general as the tree goes. */
  spirits(drink: Pick<Drink, "versions">): Ingredient[] {
    const roots = drink.versions.flatMap((version) => version.lines.filter((line) => line.unit !== "rinse").map((line) => this.catalog.root(line.ingredient_id)));
    return [...new Set(roots)].filter((one) => one?.kind === "spirit") as Ingredient[];
  }

  /**
   * The drinks an ingredient can go in (SPEC §7), garnish included, with the versions that take it, the house
   * version first. Their recipe names it, or something it counts as, or a kind of it, or something that is made
   * from it, or something the household lets it stand in for.
   */
  using(id: string): { drink: Drink; uses: Use[] }[] {
    const { catalog } = this;
    const counts = catalog.countsAs(id);
    const ranks = new Map<string, number>();
    const rank = (asked: string): number => {
      const known = ranks.get(asked);
      if (known !== undefined) return known;
      const has = (ids: string[] | undefined) => !!ids?.some((one) => counts.has(one));
      const one = catalog.get(asked);
      const is = asked === id ? 0 : counts.has(asked) ? 1 : catalog.countsAs(asked).has(id) ? 2 : has(one?.from) ? 3 : has(one?.substitutes) ? 4 : Infinity;
      ranks.set(asked, is);
      return is;
    };
    const use = (version: Version): Use[] => {
      const asked = [...version.lines, ...version.garnish].map((line) => line.ingredient_id).sort((a, b) => rank(a) - rank(b))[0];
      return asked === undefined || rank(asked) === Infinity ? [] : [{ version, ...(asked !== id && { asks: asked }) }];
    };
    return this.drinks.flatMap((drink) => {
      const uses = drink.hidden ? [] : drink.versions.flatMap(use);
      return uses.length ? [{ drink, uses }] : [];
    });
  }

  /** The drinks that fit some filters, and whether one version does on what is in it. */
  private fitting({ family = "", occasion = "", origin = "", spirit = "", strong = "", favourite = false, unmade = false, collection = "" }: Filter) {
    const collected = collection ? new Set(this.data.collections.find((one) => one.id === collection)?.drink_ids) : undefined;
    const versionsOf = (drink: Drink) => (favourite ? this.favourites(drink) : drink.versions);
    const suits = (of: Pick<Drink, "versions">): boolean =>
      (!spirit || this.spirits(of).some((one) => one.id === spirit)) && (!strong || of.versions.some((version) => strongOrLight(version, this) === strong));
    const places = this.lists.countries[origin] ?? [origin];
    const drinks = this.drinks.filter(
      (drink) =>
        !drink.hidden &&
        (!favourite || versionsOf(drink).length > 0) &&
        (!unmade || !this.made.has(drink.id)) &&
        (!collected || collected.has(drink.id)) &&
        (!family || drink.families.includes(family)) &&
        (!occasion || drink.occasions.includes(occasion)) &&
        (!origin || drink.origins.some((one) => places.includes(one))) &&
        suits({ versions: versionsOf(drink) }),
    );
    /** A drink's versions that fit, the house version first. */
    const versions = (drink: Drink): Version[] => versionsOf(drink).filter((one) => suits({ versions: [one] }));
    return { drinks, versions };
  }

  /** Every version that fits the filters, by the drink's name, a drink's house version first (SPEC §7, Tonight). */
  each(filter: Filter = {}): Required<Hit>[] {
    const { drinks, versions } = this.fitting(filter);
    return drinks.flatMap((drink) => versions(drink).map((version) => ({ drink, version })));
  }

  /**
   * Drinks for what was typed, by name, other name, a version's name or ingredient, and for the filters.
   * Each version that fits is one of its own, the house version first: a drink's name finds them all. With
   * nothing typed, the drinks by name, and no version is meant, unless it is favourites that are asked for:
   * those are versions (SPEC §10).
   */
  search(typed: string, filter: Filter = {}): Hit[] {
    const { drinks: fits, versions: suiting } = this.fitting(filter);
    if (!typed.trim()) return filter.favourite ? this.each(filter) : fits.map((drink) => ({ drink }));
    const find = finder(typed);
    const classic = nameOf("versions", "classic");
    // By name first; by what is in it after that.
    const hits = (drink: Drink): { version: Version; rank: number }[] => {
      const versions = suiting(drink);
      const ranked = (rank: (version: Version) => number | undefined) =>
        versions.flatMap((version) => {
          const at = rank(version);
          return at === undefined ? [] : [{ version, rank: at }];
        });
      const named = closest(find, [drink.name, ...(drink.builtin ? [nameOf("drinks", drink.id, "en")] : []), ...drink.aliases]);
      if (named !== undefined) return versions.map((version) => ({ version, rank: named }));
      // Nearly every drink has one called "Classic": that alone finds none of them.
      const own = ranked((version) => (version.name === classic && find(classic) !== undefined ? undefined : closest(find, [version.name, `${drink.name} ${version.name}`])));
      if (own.length) return own.sort((a, b) => a.rank - b.rank);
      return ranked((version) => (closest(find, version.lines.flatMap((line) => this.catalog.names(line.ingredient_id))) === undefined ? undefined : 10));
    };
    return fits
      .map((drink) => ({ drink, found: hits(drink) }))
      .filter(({ found }) => found.length)
      .sort((a, b) => a.found[0].rank - b.found[0].rank)
      .flatMap(({ drink, found }) => found.map(({ version }) => ({ drink, version })));
  }

  /**
   * What the brands and bottles that were typed can go in (SPEC §7): Patrón in every drink on tequila. At most
   * three of them, the closest first, and not what the search has `found` already.
   */
  withBrand(typed: string, filter: Filter = {}, found: Hit[] = []): { brand: Brand; hits: Hit[] }[] {
    const brands = this.catalog.brands(typed, this.data.items);
    if (!brands.length) return [];
    const { drinks, versions } = this.fitting(filter);
    const there = new Set(found.map(({ version }) => version?.id));
    const all = drinks.flatMap((drink) => versions(drink).flatMap((version) => (there.has(version.id) ? [] : [{ drink, version }])));
    return brands
      .map((brand) => {
        const counts = this.catalog.countsAs(brand.ingredient_id);
        return { brand, hits: all.filter(({ version }) => version.lines.some((line) => counts.has(line.ingredient_id))) };
      })
      .filter(({ hits }) => hits.length)
      .slice(0, 3);
  }

  /** A glass's name, or the user's own words for it. */
  glassName(glass: string | null, text: string | null = null): string {
    return glass === OTHER ? (text ?? "") : glass ? nameOf("glasses", glass) : "";
  }
  standIn(glass: string | null): string | undefined {
    return this.glasses.get(glass ?? "")?.stand_in;
  }

  /** The bottle a line names, while it is there. */
  bottle(line: Line): string {
    const item = line.item_id ? this.data.items.find((one) => one.id === line.item_id) : undefined;
    return item ? itemName(item, this.catalog) : "";
  }
}

// --- Amounts in words ----------------------------------------------------

/** For choosing "slice" or "slices": half a slice is still a slice. */
const count = (amount: number | null) => (amount !== null && amount <= 1 ? 1 : (amount ?? 1));

/** "22.5 ml", "2 dashes", "top up". */
export function amountText({ amount, unit }: Amount): string {
  return t(`unit.${unit}` as Key, { count: count(amount), n: amount === null ? "" : showNumber(amount, unit) });
}

/** The ingredient's name beside its amount: "1 wedge" of "Lime", but "3" "Coffee beans". */
export function lineName(line: Line, catalog: Catalog, amount = line.amount): string {
  const many = line.unit === "piece" ? count(amount) > 1 : !["slice", "wedge", "twist", "leaf", "sprig"].includes(line.unit);
  return many ? catalog.name(line.ingredient_id) : catalog.one(line.ingredient_id);
}

/** The whole line inside a sentence: "2 dashes orange bitters", "1 lemon twist". */
export function lineText(line: Line, catalog: Catalog, to: Measure, times = 1): string {
  const amount = shown(line, to, times);
  const name = catalog.inline(line.ingredient_id, lineName(line, catalog, amount.amount));
  if (!hasAmount(line.unit)) return name;
  if (["slice", "wedge", "twist", "leaf", "sprig"].includes(line.unit)) {
    return t(`unitOf.${line.unit}` as Key, { count: count(amount.amount), n: showNumber(amount.amount ?? 1, line.unit), name });
  }
  if (line.unit === "piece") return `${amountText(amount)} ${name}`;
  return t("unitOf.measure", { amount: amountText(amount), name });
}

/** A country or a part of the world, by its code, in the user's language: the browser knows them all. */
export const placeName = (code: string): string => new Intl.DisplayNames([language()], { type: "region" }).of(code) ?? code;

export const listOf = (names: string[]): string => new Intl.ListFormat(language(), { type: "conjunction" }).format(names);

// --- The difference between two versions ---------------------------------

/** The same place in two recipes: an ingredient in both, one swapped for another, or only on one side. */
export interface Pair {
  from?: Line;
  to?: Line;
}

/** Puts two lists of lines side by side. What was swapped for something of its own sort shares a row. */
export function align(from: Line[], to: Line[], catalog: Catalog): Pair[] {
  const left = [...to];
  const take = (fits: (line: Line) => boolean): Line | undefined => {
    const at = left.findIndex(fits);
    return at < 0 ? undefined : left.splice(at, 1)[0];
  };
  const pairs: Pair[] = from.map((line) => ({ from: line, to: take((other) => other.ingredient_id === line.ingredient_id) }));
  const root = (line: Line) => catalog.root(line.ingredient_id)?.id;
  const kind = (line: Line) => catalog.get(line.ingredient_id)?.kind;
  for (const alike of [root, kind]) for (const pair of pairs) pair.to ??= take((other) => alike(other) === alike(pair.from!));
  return [...pairs, ...left.map((line) => ({ to: line }))];
}

/** What changed from one version to another, a line of text for each (SPEC §4). */
export function differences(from: Version, to: Version, book: Cookbook, measure: Measure): string[] {
  const { catalog } = book;
  const out: string[] = [];
  const arrow = (a: string, b: string) => `${a} → ${b}`;
  const about = (what: string, change: string) => t("diff.about", { what, change });

  const lines = (a: Line[], b: Line[]): string[] =>
    align(a, b, catalog).flatMap(({ from, to }) => {
      if (!from) return [`+ ${lineText(to!, catalog, measure)}`];
      if (!to) return [`− ${lineText(from, catalog, measure)}`];
      const changes: string[] = [];
      const name = lineName(to, catalog);
      let [was, is] = [shown(from, measure), shown(to, measure)];
      const same = sameAmount(from, to);
      // Too small to see on the household's bar measure: then as each was written.
      if (!same && amountText(was) === amountText(is)) [was, is] = [from, to];
      if (from.ingredient_id !== to.ingredient_id) {
        const old = lineName(from, catalog);
        changes.push(same ? arrow(old, name) : arrow(`${old} ${amountText(was)}`, `${name} ${amountText(is)}`));
      } else if (!same) {
        const first = was.unit === is.unit && isMeasure(is.unit) ? showNumber(was.amount ?? 0, was.unit) : amountText(was);
        changes.push(`${name} ${arrow(first, amountText(is))}`);
      }
      const how = (line: Line) => t(`how.${line.how ?? "none"}` as Key);
      if (from.how !== to.how) changes.push(about(name, arrow(how(from), how(to))));
      if (from.optional !== to.optional) changes.push(about(name, t(to.optional ? "diff.nowOptional" : "diff.notOptional")));
      if (from.note !== to.note) changes.push(about(name, to.note ?? t("diff.noNote")));
      if (book.bottle(from) !== book.bottle(to)) changes.push(about(name, book.bottle(to) || t("diff.anyBottle")));
      return changes;
    });

  out.push(...lines(from.lines, to.lines));
  out.push(...lines(from.garnish, to.garnish).map((change) => about(t("recipe.garnish"), change)));
  if (from.method !== to.method) out.push(about(t("recipe.method"), arrow(t(`method.${from.method}` as Key), t(`method.${to.method}` as Key))));
  const glass = (version: Version) => book.glassName(version.glass, version.glass_text);
  if (glass(from) !== glass(to)) out.push(about(t("recipe.glass"), arrow(glass(from), glass(to))));
  if (from.ice !== to.ice) out.push(about(t("recipe.ice"), arrow(t(`ice.${from.ice}` as Key), t(`ice.${to.ice}` as Key))));
  if (from.serves !== to.serves) out.push(about(t("recipe.serves"), arrow(String(from.serves), String(to.serves))));
  return out;
}

// --- How strong it is ----------------------------------------------------

/** How much water the ice adds, as a part of what goes in: the usual figures, not a measurement. */
export const DILUTION: Record<string, number> = { shake: 0.25, stir: 0.2, throw: 0.2, blend: 0.4, swizzle: 0.35, build: 0.1, muddle: 0.1, heat: 0 };
export const WITH_ICE = ["shake", "stir", "throw", "blend"];
export const ALCOHOLIC = ["spirit", "liqueur", "fortified_wine", "wine", "beer_cider"];

/** The estimated strength in %, or undefined when an ingredient's own isn't known. Of the drink itself: not of what is served beside it. */
export function strength(version: Version, book: Cookbook): number | undefined {
  const { catalog } = book;
  let [volume, alcohol] = [0, 0];
  for (const line of version.lines) {
    const kind = catalog.get(line.ingredient_id)?.kind;
    if (!kind || kind === "fresh" || kind === "pantry" || line.optional || line.how === "beside") continue;
    const abv = catalog.abv(line.ingredient_id);
    if (abv === null && ALCOHOLIC.includes(kind)) return undefined;
    const ml = roughMl(line);
    volume += ml;
    alcohol += (ml * (abv ?? 0)) / 100;
  }
  if (!volume) return undefined;
  const iced = version.ice !== "none" || WITH_ICE.includes(version.method);
  // What is topped up afterwards isn't shaken or stirred with the ice.
  const still = version.lines.filter((line) => !isTop(line, catalog) && line.how !== "beside").reduce((sum, line) => sum + roughMl(line), 0);
  return (100 * alcohol) / (volume + (iced ? still * DILUTION[version.method] : 0));
}

/** Where strong begins, in %: spritzes and highballs are under it, sours and stirred drinks over. */
export const STRONG = 15;
export function strongOrLight(version: Version, book: Cookbook): "strong" | "light" | undefined {
  const percent = strength(version, book);
  return percent === undefined ? undefined : percent < STRONG ? "light" : "strong";
}

export function strengthText(version: Version, book: Cookbook): string {
  const percent = strength(version, book);
  if (percent === undefined) return "";
  return percent < 0.5 ? t("recipe.noAlcohol") : t("recipe.strength", { percent: Math.round(percent) });
}

// --- How to make it ------------------------------------------------------

/** Units of whole things: a stick, a slice, a strip of peel. */
const WHOLE = ["piece", "slice", "wedge", "twist", "leaf", "sprig"];

/** What goes in last: "top up", and anything with bubbles. */
const isTop = (line: Line, catalog: Catalog): boolean => !line.how && (line.unit === "top_up" || (line.unit !== "rinse" && catalog.is(line.ingredient_id, "fizzy")));

/** A version's lines by what is done with them: the steps say it, and the tools follow from it. */
function sorted(version: Version, book: Cookbook) {
  const { catalog } = book;
  const { method, ice, lines, garnish } = version;
  const heated = method === "heat";
  const inGlass = !["shake", "stir", "throw", "blend", "heat"].includes(method);
  // A batch built for a bowl or a jug, not in one glass.
  const bowl = method === "build" && version.serves > 1;
  const kind = (line: Line) => catalog.get(line.ingredient_id)?.kind;
  let muddled = lines.filter((line) => line.how === "muddle" && method !== "blend");
  // Muddling with nothing marked: the fruit and herbs, and the dry sugar with them.
  if (method === "muddle" && !muddled.length) {
    muddled = lines.filter((line) => !line.how && (kind(line) === "fresh" || catalog.root(line.ingredient_id)?.id === "sugar"));
  }
  const rinse = lines.filter((line) => line.unit === "rinse");
  const float = lines.filter((line) => line.how === "float");
  const rim = [...lines, ...garnish.map((line) => ({ ...line, optional: false }))].filter((line) => line.how === "rim");
  const drop = lines.filter((line) => line.how === "drop");
  const beside = lines.filter((line) => line.how === "beside");
  let top = heated ? [] : lines.filter((line) => isTop(line, catalog) && !muddled.includes(line));
  let main = lines.filter((line) => ![...muddled, ...rinse, ...float, ...rim, ...drop, ...beside, ...top].includes(line));
  // With nothing under it, the first of what would be topped up is simply poured.
  if (inGlass && ice === "none" && !main.length && !muddled.length) [main, top] = [top.slice(0, 1), top.slice(1)];
  // Whole spices, peel and slices give their taste slowly, and are not for the glass.
  const steeped = heated && main.some((line) => WHOLE.includes(line.unit));
  // A drink built in the glass from more than one thing is stirred there, unless it is only bubbles or is swizzled.
  const stirred = inGlass && !bowl && method !== "swizzle" && main.length + muddled.length + top.length > 1 && main.length + muddled.length > 0;
  return { heated, inGlass, bowl, muddled, rinse, float, rim, drop, beside, top, main, steeped, stirred };
}

/** The steps, worked out from the method, the glass, the ice and the lines, so no recipe needs translating (SPEC §4). */
export const steps = (version: Version, book: Cookbook, measure: Measure, times = 1): string[] => guided(version, book, measure, times).map(({ text }) => text);

/** A step, and the how-to page about it (SPEC §7.1): only on the first step about the same thing. */
export interface Step {
  text: string;
  howto?: Howto;
}

/** The same steps, each with where to read more. */
export function guided(version: Version, book: Cookbook, measure: Measure, times = 1): Step[] {
  const { catalog } = book;
  const { method, ice, garnish } = version;
  const out: Step[] = [];
  const put = (text: string, howto?: Howto) => out.push({ text, ...(howto && !out.some((one) => one.howto === howto) && { howto }) });
  const names = (some: Line[]) =>
    listOf(
      some.map((line) => {
        const name = catalog.inline(line.ingredient_id, lineName({ ...line, unit: line.unit === "piece" ? "piece" : "ml" }, catalog, (line.amount ?? 1) * times));
        return line.optional ? t("make.optional", { name }) : name;
      }),
    );
  const say = (key: Key, some?: Line[]) => {
    if (!some) put(t(key), HOWTO_OF[key]);
    else if (some.length) put(t(key, { list: names(some) }), HOWTO_OF[key]);
  };

  const { heated, inGlass, bowl, muddled, rinse, float, rim, drop, beside, top, main, steeped, stirred } = sorted(version, book);
  const warmed = version.glass === "heatproof" || version.glass === "coffee_mug";
  const hot = warmed || heated || book.drink(version.drink_id)?.families.includes("hot");

  if (warmed && !heated && !bowl) say("make.warm");
  else if (ice === "none" && !hot && !bowl) say("make.chill");
  say("make.rim", rim);
  say("make.rinse", rinse);
  if (!heated) say(inGlass ? "make.muddleGlass" : method === "stir" ? "make.muddleMixing" : "make.muddleShaker", muddled);

  if (heated) {
    say("make.heat", main);
    if (steeped) say("make.steep");
    say(version.serves > 1 ? "make.serveMany" : "make.pourOut");
  } else if (bowl) {
    say("make.bowl", main);
    say("make.bowlTop", top);
    say(ice === "none" ? "make.serveMany" : "make.serveManyIce");
  } else if (inGlass) {
    say(muddled.length ? "make.add" : "make.pour", main);
    if (method === "swizzle") say(ice === "crushed" || ice === "none" ? "make.swizzleCrushed" : "make.swizzle");
    else if (ice !== "none") say(`make.fill_${ice}` as Key);
    say("make.top", top);
    if (stirred) say("make.stirGently");
  } else {
    if (method === "shake" && main.some((line) => catalog.is(line.ingredient_id, "foams"))) {
      say("make.dryShake", main);
      say("make.shakeAgain");
    } else say(`make.${method}` as Key, main);
    say(method === "blend" ? "make.pourOut" : (`make.strain_${ice}` as Key));
    say("make.top", top);
  }
  say("make.float", float);
  say("make.drop", drop);
  if (beside.length) put(t("make.beside", { list: listOf(beside.map((line) => lineText(line, catalog, measure, times))) }));
  const pieces = garnish.filter((line) => line.how !== "rim");
  const text = listOf(pieces.map((line) => lineText(line, catalog, measure, times)));
  if (pieces.length) put(t("make.garnish", { list: text }), pieces.some((line) => line.unit === "twist") ? "twist" : undefined);
  return out;
}

// --- What it takes -------------------------------------------------------

/** The tools a recipe can ask for, in the order they are named. Each has a name in the language files (`tool`). */
export const TOOLS = [
  "bar_measure", "measuring_cup", "citrus_press", "muddler", "shaker", "mixing_glass", "blender", "pot", "bowl",
  "bar_spoon", "swizzle_stick", "strainer", "fine_strainer", "ladle", "ice_crusher", "saucer", "peeler", "grater",
] as const;
export type Tool = (typeof TOOLS)[number];

/** In a pot or a bowl, from how many ml a bar measure is too small. */
const LARGE = 100;
/** What is grated over a drink. */
const GRATED = ["nutmeg"];

/**
 * The tools a version takes, worked out like the steps (SPEC §4, What you need). What every kitchen has, a knife
 * or a teaspoon, isn't named.
 */
export function tools(version: Version, book: Cookbook): Tool[] {
  const { catalog } = book;
  const { method, ice, lines, garnish } = version;
  const { heated, inGlass, bowl, muddled, float, rim, main, steeped, stirred } = sorted(version, book);
  const all = [...lines, ...garnish];
  const is = (line: Line, test: (one: Ingredient) => unknown) => catalog.line(line.ingredient_id).some(test);
  const measured = all.filter((line) => isMeasure(line.unit));
  const batch = heated || bowl;
  const need = new Set<Tool>();
  const add = (when: unknown, ...some: Tool[]) => {
    if (when) for (const one of some) need.add(one);
  };

  add(measured.some((line) => !batch || roughMl(line) < LARGE), "bar_measure");
  add(batch && measured.some((line) => roughMl(line) >= LARGE), "measuring_cup");
  add(all.some((line) => is(line, (one) => one.made === "squeeze")), "citrus_press");
  add(muddled.length && !heated, "muddler");
  if (heated) {
    add(true, "pot");
    add(steeped, "strainer");
    add(version.serves > 1, "ladle");
  } else if (bowl) add(true, "bowl");
  else if (inGlass) {
    add(method === "swizzle", "swizzle_stick");
    add(stirred, "bar_spoon");
  } else if (method === "blend") add(true, "blender");
  else {
    add(method === "stir", "mixing_glass", "bar_spoon");
    add(method !== "stir", "shaker");
    add(true, "strainer");
    // Bits of fruit and herbs, and the last of the foam, are caught by a finer one.
    add([...muddled, ...main].some((line) => catalog.get(line.ingredient_id)?.kind === "fresh" || catalog.is(line.ingredient_id, "foams")), "fine_strainer");
  }
  add(float.length || all.some((line) => line.unit === "barspoon"), "bar_spoon");
  // A swizzle is made on crushed ice whatever the glass is served with; a blender crushes its own.
  add(method !== "blend" && !heated && (ice === "crushed" || (method === "swizzle" && ice === "none")), "ice_crusher");
  add(rim.length, "saucer");
  add(all.some((line) => line.unit === "twist"), "peeler");
  add(all.some((line) => is(line, (one) => GRATED.includes(one.id))), "grater");
  return TOOLS.filter((one) => need.has(one));
}
