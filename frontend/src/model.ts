// What the server sent, made easy to show: names, the ingredient tree, search, and groups. No drawing here.

import type { Bar, Builtin, Item, RawIngredient, SwizzleData } from "./api.ts";
import { builtinName, language } from "./i18n/index.ts";

export interface Ingredient extends RawIngredient {
  name: string;
  builtin: boolean;
}

/** Lower case without accents and apostrophes, so "creme" finds "Crème" and "gordons" finds "Gordon's". */
export const fold = (text: string): string =>
  text.normalize("NFD").replace(/[\p{M}'’]/gu, "").toLowerCase();

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, language());

export interface Found {
  one: Ingredient;
  /** The name on the bottle that was searched for, when that is what matched: "Cointreau". */
  alias?: string;
}

/** The built-in ingredients and the user's own, as one tree. */
export class Catalog {
  readonly kinds: string[];
  private all = new Map<string, Ingredient>();
  private below = new Map<string | null, Ingredient[]>();

  constructor(builtin: Builtin, own: RawIngredient[]) {
    this.kinds = builtin.kinds;
    for (const raw of builtin.ingredients) this.all.set(raw.id, { ...raw, name: builtinName(raw.id), builtin: true });
    for (const raw of own) this.all.set(raw.id, { ...raw, name: raw.name ?? "", builtin: false });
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

  /**
   * Ingredients for what was typed: every word has to start a word in the name, in the user's language
   * or in English, or in a well-known name on the bottle. The name itself first, then names with those
   * very words ("London dry gin" for "gin"), then names that begin with it ("Ginger ale"), then the rest.
   */
  search(typed: string): Found[] {
    const query = fold(typed.trim());
    if (!query) return [];
    const words = query.split(/\s+/);
    const parts = (name: string) => name.split(/[^\p{L}\p{N}]+/u);
    const matches = (name: string) => words.every((word) => parts(name).some((part) => part.startsWith(word)));
    const rank = (name: string) => (name === query ? 0 : words.every((word) => parts(name).includes(word)) ? 1 : name.startsWith(query) ? 2 : 3);
    const found: (Found & { rank: number })[] = [];
    for (const one of this.all.values()) {
      const names = [one.name, ...(one.builtin ? [builtinName(one.id, "en")] : [])].map(fold).filter(matches);
      if (names.length) {
        found.push({ one, rank: Math.min(...names.map(rank)) });
        continue;
      }
      const alias = one.aliases?.find((name) => matches(fold(name)));
      if (alias) found.push({ one, alias, rank: rank(fold(alias)) });
    }
    return found.sort((a, b) => a.rank - b.rank || byName(a.one, b.one)).map(({ one, alias }) => ({ one, alias }));
  }
}

/** What an item is called: its label, else what it is. */
export function itemName(item: Item, catalog: Catalog): string {
  const name = item.label ?? catalog.name(item.ingredient_id);
  return item.vintage ? `${name} ${item.vintage}` : name;
}

export const inUse = (data: SwizzleData): Bar[] => data.bars.filter((bar) => !bar.away);

/** The Bar tab's choice: a bar's id, or everything at once. */
export const ALL = "all";

/** The remembered choice when it still holds, else the first bar in use. */
export function pickBar(data: SwizzleData, remembered: string | null): string {
  if (remembered === ALL && inUse(data).length > 1) return ALL;
  return data.bars.find((bar) => bar.id === remembered)?.id ?? inUse(data)[0]?.id ?? "";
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

/** Whether the best-before date has passed, on this device's calendar. The day itself is still good. */
export function isPast(item: Item, now = new Date()): boolean {
  const two = (n: number) => String(n).padStart(2, "0");
  const today = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  return item.status !== "out" && item.best_before !== null && item.best_before < today;
}

/** Which fields a kind's form shows (SPEC §4, §6). */
export function fieldsFor(kind: string) {
  const counted = ["beer_cider", "mixer", "fresh", "dairy_egg"].includes(kind);
  return {
    count: counted,
    spares: !counted,
    abv: ["spirit", "liqueur", "fortified_wine", "wine", "beer_cider", "bitters"].includes(kind),
    label: kind !== "fresh",
    maker: ["spirit", "fortified_wine", "wine", "beer_cider"].includes(kind),
    vintage: ["fortified_wine", "wine"].includes(kind),
    opened: kind !== "fresh",
  };
}
