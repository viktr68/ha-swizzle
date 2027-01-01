// What the server sent, made easy to show: names, the ingredient tree, search, and groups. No drawing here.

import type { Bar, Builtin, Item, Range, RawIngredient, SwizzleData } from "./api.ts";
import { builtinName, keepsCapital, language, oneName } from "./i18n/index.ts";
import { sharedPicture } from "./studio.ts";

export interface Ingredient extends RawIngredient {
  name: string;
  builtin: boolean;
}

/** Lower case without accents and apostrophes, so "creme" finds "Crème" and "gordons" finds "Gordon's". */
export const fold = (text: string): string =>
  text.normalize("NFD").replace(/[\p{M}'’]/gu, "").toLowerCase();

export const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, language());

const parts = (name: string) => name.split(/[^\p{L}\p{N}]+/u);

/**
 * Finds what was typed: every word has to start a word in the name. Gives how close the name is, lower
 * is closer: the name itself, then names with those very words ("London dry gin" for "gin"), then names
 * that begin with it ("Ginger ale"), then the rest. Undefined: no match, or nothing was typed.
 */
export function finder(typed: string): (name: string) => number | undefined {
  const query = fold(typed.trim());
  const words = parts(query).filter(Boolean);
  return (raw) => {
    const name = fold(raw);
    if (!words.length || !words.every((word) => parts(name).some((part) => part.startsWith(word)))) return undefined;
    return name === query ? 0 : words.every((word) => parts(name).includes(word)) ? 1 : name.startsWith(query) ? 2 : 3;
  };
}

/** The closest of some names for a finder; undefined when none match. */
export function closest(find: (name: string) => number | undefined, names: string[]): number | undefined {
  const ranks = names.map(find).filter((rank) => rank !== undefined);
  return ranks.length ? Math.min(...ranks) : undefined;
}

export interface Found {
  one: Ingredient;
  /** The name on the bottle that was searched for, when that is what matched: "Cointreau". */
  alias?: string;
}

/** A name on a bottle, and what is in it. */
export interface Brand {
  name: string;
  ingredient_id: string;
}

/** The built-in ingredients and the user's own, as one tree. */
/** What a drink can taste of (SPEC §4). */
export const TASTES = ["sour", "sweet", "bitter", "herbal", "fruity", "spicy", "smoky", "creamy"] as const;
export type Taste = (typeof TASTES)[number];

export class Catalog {
  readonly kinds: string[];
  private kindGlass: Record<string, string>;
  private kindDays: Record<string, number>;
  /** Built-in ones as they are built in, where the user changed how long they keep. */
  private builtinDays = new Map<string, number | null>();
  /** The same for how cold they are served. */
  private builtinRange = new Map<string, Range | null>();
  /** And how it is made at home as Swizzle has it, where the household does it its own way. */
  private ownWay = new Map<string, boolean>();
  private all = new Map<string, Ingredient>();
  private below = new Map<string | null, Ingredient[]>();

  constructor(builtin: Builtin, own: RawIngredient[], overrides: SwizzleData["ingredient_overrides"] = []) {
    this.kinds = builtin.kinds;
    this.kindGlass = builtin.lists.kind_glass;
    this.kindDays = builtin.lists.kind_fresh_days;
    for (const raw of builtin.ingredients) this.all.set(raw.id, { ...raw, name: builtinName(raw.id), builtin: true });
    for (const raw of own) this.all.set(raw.id, { ...raw, name: raw.name ?? "", builtin: false });
    for (const { id, glass, fresh_days, substitutes, serve_c, homemade } of overrides) {
      const one = this.all.get(id);
      if (!one) continue;
      if (fresh_days != null) this.builtinDays.set(id, one.fresh_days ?? null);
      if (homemade) this.ownWay.set(id, !!one.homemade);
      if (serve_c) this.builtinRange.set(id, one.serve_c ?? null);
      this.all.set(id, { ...one, ...(glass && { glass }), ...(fresh_days != null && { fresh_days }), ...(substitutes && { substitutes }), ...(serve_c && { serve_c }), ...(homemade && { homemade }) });
    }
    for (const one of this.all.values()) {
      const parent = one.parent_id ?? null;
      this.below.set(parent, [...(this.below.get(parent) ?? []), one]);
    }
    for (const list of this.below.values()) list.sort(byName);
  }

  get(id: string): Ingredient | undefined {
    return this.all.get(id);
  }
  name(id: string): string {
    return this.all.get(id)?.name ?? "";
  }
  own(): Ingredient[] {
    return [...this.all.values()].filter((one) => !one.builtin).sort(byName);
  }

  /** The names above an ingredient, the most general first: ["Whiskey", "Scotch"]. */
  above(id: string): string[] {
    const names: string[] = [];
    for (let one = this.up(this.all.get(id)); one; one = this.up(one)) names.unshift(one.name);
    return names;
  }
  private up(one: Ingredient | undefined): Ingredient | undefined {
    return one?.parent_id ? this.all.get(one.parent_id) : undefined;
  }

  /** A kind's ingredients in tree order, each with how deep it is. */
  tree(kind: string): { one: Ingredient; depth: number }[] {
    const out: { one: Ingredient; depth: number }[] = [];
    const walk = (list: Ingredient[], depth: number) => {
      for (const one of list) {
        out.push({ one, depth });
        walk(this.below.get(one.id) ?? [], depth + 1);
      }
    };
    walk((this.below.get(null) ?? []).filter((one) => one.kind === kind), 0);
    return out;
  }

  /** What counts as it because it stands below it (SPEC §5), in tree order; and what stands there but is flavoured, so it doesn't. */
  beneath(id: string): { counts: Ingredient[]; flavoured: Ingredient[] } {
    const out = { counts: [] as Ingredient[], flavoured: [] as Ingredient[] };
    const walk = (at: string) => {
      for (const one of this.below.get(at) ?? []) {
        if (one.flavoured) out.flavoured.push(one);
        else {
          out.counts.push(one);
          walk(one.id);
        }
      }
    };
    walk(id);
    return out;
  }

  /** Ingredients for what was typed, by name in the user's language or in English, or by a well-known name on the bottle. */
  search(typed: string): Found[] {
    const find = finder(typed);
    const found: (Found & { rank: number })[] = [];
    for (const one of this.all.values()) {
      const rank = closest(find, this.names(one.id));
      if (rank !== undefined) {
        found.push({ one, rank });
        continue;
      }
      const alias = one.aliases?.find((name) => find(name) !== undefined);
      if (alias) found.push({ one, alias, rank: find(alias)! });
    }
    return found.sort((a, b) => a.rank - b.rank || byName(a.one, b.one)).map(({ one, alias }) => ({ one, alias }));
  }

  /** The names to find an ingredient by: in the user's language, and in English. */
  names(id: string): string[] {
    const one = this.all.get(id);
    return one ? [one.name, ...(one.builtin ? [builtinName(id, "en")] : [])] : [];
  }

  /** What one of it is called: "Lemon", where the bar says "Lemons". */
  one(id: string): string {
    return this.all.get(id)?.builtin ? oneName(id) : this.name(id);
  }

  /** A name (of this ingredient) as it is written inside a sentence. The user's own stay as typed. */
  inline(id: string, name = this.name(id)): string {
    if (!this.all.get(id)?.builtin || keepsCapital(id)) return name;
    // Dutch writes IJ as one letter.
    const first = name.startsWith("IJ") ? 2 : 1;
    return name.slice(0, first).toLocaleLowerCase(language()) + name.slice(first);
  }

  /** The ingredient and those above it, the closest first. */
  line(id: string): Ingredient[] {
    const line: Ingredient[] = [];
    for (let one = this.all.get(id); one; one = this.up(one)) line.push(one);
    return line;
  }

  /** What it counts as in a recipe (SPEC §5), as matching.py has it: itself and those above, but a citrus vodka is no vodka. */
  countsAs(id: string): Set<string> {
    const line = this.line(id);
    const end = line.findIndex((one) => one.flavoured);
    return new Set((end < 0 ? line : line.slice(0, end + 1)).map((one) => one.id));
  }

  /**
   * The brands and bottles with what was typed in their name, and what each one is: the user's own first, then
   * the well-known names. A well-known name that one of the user's bottles already answers for is left out, and
   * so is a bottle that is kept out of drinks: this is about what they can go in.
   */
  brands(typed: string, items: Item[]): Brand[] {
    if (typed.trim().length < 3) return [];
    const find = finder(typed);
    const byRank = (a: { rank: number; name: string }, b: { rank: number; name: string }) => a.rank - b.rank || byName(a, b);
    const own = items.flatMap((item) => {
      const rank = closest(find, [item.label, item.producer, [item.producer, item.label].filter(Boolean).join(" ")].flatMap((name) => name || []));
      return rank === undefined ? [] : [{ name: item.label ?? item.producer!, ingredient_id: item.ingredient_id, rank, unmixed: item.unmixed }];
    });
    const known = [...this.all.values()].flatMap((one) =>
      (one.aliases ?? []).flatMap((name) => {
        const rank = find(name);
        return rank === undefined || own.some((mine) => this.line(mine.ingredient_id).some((above) => above.id === one.id)) ? [] : [{ name, ingredient_id: one.id, rank }];
      }),
    );
    const seen = new Set<string>();
    return [...own.filter((one) => !one.unmixed).sort(byRank), ...known.sort(byRank)]
      .filter(({ name, ingredient_id }) => {
        const key = `${ingredient_id} ${fold(name)}`;
        return !seen.has(key) && seen.add(key);
      })
      .map(({ name, ingredient_id }) => ({ name, ingredient_id }));
  }

  /** The most general ingredient above it: gin for a London dry. */
  root(id: string): Ingredient | undefined {
    return this.line(id).at(-1);
  }

  /** How strong it is: its own figure, else that of the nearest one above. Null: nobody has said. */
  abv(id: string): number | null {
    return this.line(id).find((one) => one.abv != null)?.abv ?? null;
  }

  /** What it tastes of: its own, else that of the nearest one above. Undefined: nothing worth saying. */
  tastes(id: string): Partial<Record<Taste, number>> | undefined {
    return this.line(id).find((one) => one.tastes)?.tastes;
  }

  /** Whether it, or something above it, is marked fizzy or foaming. */
  is(id: string, what: "fizzy" | "foams"): boolean {
    return this.line(id).some((one) => one[what]);
  }

  /** Whether it is a kind of beer, wine or soft drink: something that starts out served as it is (SPEC §4a), as plans.py has it. */
  served(id: string): boolean {
    const line = this.line(id);
    return line.find((one) => one.serve != null)?.serve ?? ["fortified_wine", "wine", "beer_cider"].includes(line[0]?.kind);
  }

  /** Whether its homemade recipe is the household's, not Swizzle's (SPEC §6d). */
  ownHomemade(id: string): boolean {
    const one = this.all.get(id);
    return !!one?.homemade && (!one.builtin || this.ownWay.has(id));
  }
  /** Whether there is a recipe of Swizzle's behind it to go back to. */
  swizzlesHomemade(id: string): boolean {
    return this.ownWay.get(id) ?? false;
  }
  /** How many days it keeps when it is made at home, as fresh.py has it. */
  homemadeKeeps(id: string): number | null {
    const days = this.all.get(id)?.homemade?.fresh_days;
    return days == null || (!this.ownHomemade(id) && this.saidKeeps(id) !== undefined) ? this.keeps(id) : days || null;
  }

  /** How it is usually served as it is (SPEC §4a): its own, else that of the nearest one above. */
  ways(id: string): string[] {
    return this.line(id).find((one) => one.ways)?.ways ?? [];
  }

  /** How many days it keeps (SPEC §6b), as fresh.py has it. Null: it just keeps, or nobody has said. */
  keeps(id: string): number | null {
    return this.nearestDays(this.line(id));
  }
  /** What the user said of this very ingredient; undefined: nothing. 0: it just keeps. */
  saidKeeps(id: string): number | undefined {
    const one = this.all.get(id);
    return one && (!one.builtin || this.builtinDays.has(id)) ? (one.fresh_days ?? undefined) : undefined;
  }
  /** The same as `keeps`, had the user said nothing of this one. */
  usuallyKeeps(id: string): number | null {
    const [one, ...above] = this.line(id);
    if (!one) return null;
    const own = this.builtinDays.has(id) ? this.builtinDays.get(id) : one.builtin ? one.fresh_days : null;
    return this.nearestDays([{ ...one, fresh_days: own }, ...above]);
  }
  private nearestDays(line: Ingredient[]): number | null {
    const said = line.find((one) => one.fresh_days != null)?.fresh_days;
    return said === undefined ? (this.kindDays[line[0]?.kind] ?? null) : said || null;
  }

  /** How cold it is best served (SPEC §6c), as serving.py has it. Null: nobody has said. */
  serves(id: string): Range | null {
    return this.line(id).find((one) => one.serve_c)?.serve_c ?? null;
  }
  /** What the user said of this very ingredient, if anything. */
  saidServes(id: string): Range | undefined {
    const one = this.all.get(id);
    return one && (!one.builtin || this.builtinRange.has(id)) ? (one.serve_c ?? undefined) : undefined;
  }
  /** The same as `serves`, had the user said nothing of this one. */
  usuallyServes(id: string): Range | null {
    const [one, ...above] = this.line(id);
    const own = !one?.builtin ? null : this.builtinRange.has(id) ? this.builtinRange.get(id) : one.serve_c;
    return own ?? above.find((other) => other.serve_c)?.serve_c ?? null;
  }
  /** Whether it is something that is served as it is (SPEC §4a), or is known to be best at some temperature. */
  isServed(id: string): boolean {
    const line = this.line(id);
    return !!line.length && (fieldsFor(line[0].kind).serve || !!this.serves(id));
  }

  /** What may stand in for it, the first choice first (SPEC §5). */
  swaps(id: string): Ingredient[] {
    return (this.all.get(id)?.substitutes ?? []).flatMap((one) => this.all.get(one) ?? []);
  }
  /** Everything something may stand in for. */
  swapped(): Ingredient[] {
    return [...this.all.values()].filter((one) => one.substitutes?.length).sort(byName);
  }

  /** The name of its picture: its own, else that of the nearest one above (SPEC §4c). Null: only its kind is known. */
  picture(id: string): string | null {
    return this.line(id).find((one) => one.picture)?.picture ?? null;
  }
  /** The photo that goes before its picture: the household's of this one, else of the nearest one above. */
  photo(id: string): string | undefined {
    return this.line(id).find((one) => one.photo_ids?.length)?.photo_ids![0];
  }

  /** What to show of it: that photo and whose it is, else the picture that ships with Swizzle, which is nobody's. */
  lead(id: string): { id: string; of: Ingredient | null } | undefined {
    const photo = this.photo(id);
    if (photo) return { id: photo, of: this.line(id).find((one) => one.photo_ids?.length)! };
    const picture = sharedPicture(this.picture(id));
    return picture ? { id: picture, of: null } : undefined;
  }
  /** The same for something in a bar: a bottle's own photo goes first. */
  cover(item: Pick<Item, "ingredient_id" | "photo_ids">): string | undefined {
    return item.photo_ids[0] ?? this.lead(item.ingredient_id)?.id;
  }

  /** What it is served in: its own glass, else the nearest one's up the tree, else its kind's (SPEC §4b). */
  glass(id: string): string | null {
    const line = this.line(id);
    return line.find((one) => one.glass)?.glass ?? this.kindGlass[line[0]?.kind] ?? null;
  }
}

/** What an item is called: its label, else what it is. */
export function itemName(item: Pick<Item, "label" | "ingredient_id" | "vintage">, catalog: Catalog): string {
  const name = item.label ?? catalog.name(item.ingredient_id);
  return item.vintage ? `${name} ${item.vintage}` : name;
}

/**
 * What the form starts from when something that is missing turns out to be there (SPEC §7): `again`, the one
 * at that bar that had run out, as the server has it once it is bought again (bars.set_status); else a new one.
 */
export function nowThere(data: SwizzleData, catalog: Catalog, ingredient_id: string, bar_id: string, today: string): { item: Item; again?: Item } | undefined {
  const kind = catalog.get(ingredient_id)?.kind;
  if (!kind) return undefined;
  const out = data.items.filter((item) => item.ingredient_id === ingredient_id && !item.unmixed && item.status === "out" && (item.bar_id === bar_id || item.bar_id === null));
  if (out.length === 1) return { item: { ...out[0], status: "have", bought_on: today, opened_on: null, best_before: null, not_first: false, homemade: false }, again: out[0] };
  const blank = {
    label: null, producer: null, vintage: null, abv: null, spares: 0, count: null, size_ml: null, remaining_ml: null, empty_g: null, full_g: null, amount_at: null,
    opened_on: null, best_before: null, location: null, serve: false, not_first: false, homemade: false, glass: null, glass_text: null, notes: null, photo_ids: [], off_menu: false,
    unmixed: false, ways: null,
  };
  return { item: { ...blank, id: "", bar_id, ingredient_id, status: "have", bought_on: fieldsFor(kind).opened ? null : today } };
}

/** What a tap that changes how much there is can lose, to put it back. */
export const stock = ({ status, count, spares, size_ml, remaining_ml, amount_at, bought_on, opened_on, best_before, not_first, homemade }: Item) =>
  ({ status, count, spares, size_ml, remaining_ml, amount_at, bought_on, opened_on, best_before, not_first, homemade });

/** There is some of it, as matching.py has it. */
export const onHand = ({ status, spares }: Pick<Item, "status" | "spares">): boolean => status !== "out" || spares > 0;

/** It may go in a drink, and there is some of it (SPEC §5). */
export const mixes = (item: Pick<Item, "status" | "spares" | "unmixed">): boolean => !item.unmixed && onHand(item);

/** Everything there is some of at a bar in use, by what it counts as: a London dry is there as itself and as gin. */
export function atHome(data: SwizzleData, catalog: Catalog): Set<string> {
  const used = new Set<string | null>([null, ...inUse(data).map((bar) => bar.id)]);
  return new Set(data.items.filter((item) => onHand(item) && used.has(item.bar_id)).flatMap((item) => [...catalog.countsAs(item.ingredient_id)]));
}

/** Kinds that are poured by the ml, so that how much is left can be kept track of. As in amounts.py. */
export const isMeasured = (kind: string | undefined): boolean =>
  ["spirit", "liqueur", "fortified_wine", "wine", "beer_cider", "syrup", "juice", "mixer"].includes(kind ?? "");

export const inUse = (data: SwizzleData): Bar[] => data.bars.filter((bar) => !bar.away);

/** The Bar tab's choice: a bar's id, or everything at once. */
export const ALL = "all";

/** The remembered choice when it still holds, else the first bar in use. */
export function pickBar(data: SwizzleData, remembered: string | null): string {
  if (remembered === ALL && inUse(data).length > 1) return ALL;
  return data.bars.find((bar) => bar.id === remembered)?.id ?? inUse(data)[0]?.id ?? "";
}

/** The same for what can be made: a bar that is put away makes nothing, so the first one in use then. */
export function pickBarInUse(data: SwizzleData, remembered: string | null): string {
  const choice = pickBar(data, remembered);
  return choice === ALL || inUse(data).some((bar) => bar.id === choice) ? choice : (inUse(data)[0]?.id ?? "");
}

export interface Section {
  /** The bar these are at; null for what all bars share; undefined when it goes without saying. */
  bar?: Bar | null;
  items: Item[];
}

/** What to show for the choice: the bar's own items, then the shared ones apart. */
export function sectionsFor(data: SwizzleData, choice: string): Section[] {
  const used = inUse(data);
  const at = (id: string | null) => data.items.filter((item) => item.bar_id === id);
  if (choice === ALL) {
    return [...used.map((bar) => ({ bar, items: at(bar.id) })), { bar: null, items: at(null) }].filter((s) => s.items.length);
  }
  const bar = data.bars.find((one) => one.id === choice);
  if (!bar) return [];
  // A bar put away is shown by itself; with only one bar, "shared" means nothing.
  if (bar.away) return [{ items: at(bar.id) }];
  if (used.length === 1) return [{ items: [...at(bar.id), ...at(null)] }];
  const shared = at(null);
  return [{ items: at(bar.id) }, ...(shared.length ? [{ bar: null, items: shared }] : [])];
}

export interface Group {
  key: string;
  items: Item[];
}

/** Items under headings, in the order of the kinds or the places; by name within each. "" has no place. */
export function groupItems(items: Item[], by: "kind" | "place", data: SwizzleData, catalog: Catalog): Group[] {
  const order = by === "kind" ? catalog.kinds : [...data.settings.locations.map((place) => place.id), ""];
  const keyOf = (item: Item) => (by === "kind" ? (catalog.get(item.ingredient_id)?.kind ?? "other") : (item.location ?? ""));
  const names = new Map(items.map((item) => [item.id, itemName(item, catalog)]));
  return order
    .map((key) => ({
      key,
      items: items
        .filter((item) => keyOf(item) === key)
        .sort((a, b) => names.get(a.id)!.localeCompare(names.get(b.id)!, language())),
    }))
    .filter((group) => group.items.length);
}

/** Which fields a kind's form shows (SPEC §4, §6). */
export function fieldsFor(kind: string) {
  const counted = ["beer_cider", "mixer", "fresh", "dairy_egg"].includes(kind);
  return {
    count: counted,
    spares: !counted,
    abv: ["spirit", "liqueur", "fortified_wine", "wine", "beer_cider", "bitters"].includes(kind),
    serve: ["spirit", "liqueur", "fortified_wine", "wine", "beer_cider", "bitters", "juice", "mixer"].includes(kind),
    label: kind !== "fresh",
    maker: ["spirit", "fortified_wine", "wine", "beer_cider"].includes(kind),
    vintage: ["fortified_wine", "wine"].includes(kind),
    opened: kind !== "fresh",
  };
}
