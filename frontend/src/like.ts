// More like this (SPEC §7c): how alike two drinks are, or two things served as they are, and why. Worked out from
// the recipes and the built-in tastes; nothing is asked of anybody. No drawing here.

import type { Item } from "./api.ts";
import { t, type Key } from "./i18n/index.ts";
import { groupOf } from "./menus.ts";
import { TASTES, type Catalog, type Taste } from "./model.ts";
import { type Cookbook, type Drink, type Version } from "./recipes.ts";
import { roughMl } from "./units.ts";

/** What each counts for. One that nothing is known about is left out of the sum. */
const WEIGHTS = { base: 3, families: 3, ingredients: 2, tastes: 2 };
const SERVED = { style: 3, tastes: 2, strength: 1 };
/** Less alike than this isn't shown. */
export const ENOUGH = 0.5;
export const MOST = 5;
/** A taste is worth naming when it is at least this part of what both taste of. */
const PART = 0.2;

export interface Alike<T> {
  one: T;
  /** 0 to 1. */
  score: number;
  /** In a line: "Gin too · Sour · tastes: sour, herbal". */
  why: string;
}

type Flavour = Partial<Record<Taste, number>>;
type Scores<K extends string> = Partial<Record<K, number>>;

const total = <K extends string>(weights: Record<K, number>, scores: Scores<K>): number => {
  let [sum, weight] = [0, 0];
  for (const key in weights) {
    const score = scores[key];
    if (score === undefined) continue;
    sum += weights[key] * score;
    weight += weights[key];
  }
  return weight ? sum / weight : 0;
};

/** How much of the way down the tree two ingredients share: 1 the same, 0 nothing. */
export function nearness(a: string, b: string, catalog: Catalog): number {
  const [one, other] = [a, b].map((id) => catalog.line(id).map(({ id }) => id));
  const shared = one.filter((id) => other.includes(id)).length;
  return one.length + other.length ? (2 * shared) / (one.length + other.length) : 0;
}

/** How much two tastes point the same way. Undefined: nothing is known of one of them. */
function cosine(a: Flavour, b: Flavour): number | undefined {
  let [dot, one, other] = [0, 0, 0];
  for (const taste of TASTES) {
    const [x, y] = [a[taste] ?? 0, b[taste] ?? 0];
    dot += x * y;
    one += x * x;
    other += y * y;
  }
  return one && other ? dot / Math.sqrt(one * other) : undefined;
}

/** The two tastes they share most of. */
function sharedTastes(a: Flavour, b: Flavour): string {
  const part = (of: Flavour) => {
    const all = Object.values(of).reduce((sum, n) => sum + n, 0) || 1;
    return (taste: Taste) => (of[taste] ?? 0) / all;
  };
  const [x, y] = [part(a), part(b)];
  const both = TASTES.map((taste) => ({ taste, part: Math.min(x(taste), y(taste)) })).filter((one) => one.part >= PART);
  both.sort((one, other) => other.part - one.part);
  return both.length ? t("like.tastes", { tastes: both.slice(0, 2).map(({ taste }) => t(`taste.${taste}` as Key)).join(", ") }) : "";
}

interface Profile {
  /** The ingredient that gives the most of the alcohol. */
  base?: string;
  things: string[];
  tastes: Flavour;
}

function profileOf(version: Version, catalog: Catalog): Profile {
  const tastes: Flavour = {};
  const things = new Set<string>();
  let [base, most] = [undefined as string | undefined, 0];
  for (const line of version.lines) {
    if (line.optional || line.how === "beside") continue;
    const id = line.ingredient_id;
    if (!catalog.line(id).some((one) => one.staple)) things.add(id);
    const ml = roughMl(line);
    const alcohol = ml * (catalog.abv(id) ?? 0);
    if (alcohol > most) [base, most] = [id, alcohol];
    const own = catalog.tastes(id);
    for (const taste of TASTES) if (own?.[taste]) tastes[taste] = (tastes[taste] ?? 0) + ml * own[taste]!;
  }
  return { base, things: [...things], tastes };
}

function ingredientsAlike(a: string[], b: string[], catalog: Catalog): number | undefined {
  if (!a.length || !b.length) return undefined;
  const best = (from: string[], to: string[]) => from.reduce((sum, id) => sum + Math.max(...to.map((other) => nearness(id, other, catalog))), 0);
  return (best(a, b) + best(b, a)) / (a.length + b.length);
}

/** The drinks most like this one, the most alike first. Goes by each drink's house version. */
export function drinksLike(drink: Drink, book: Cookbook): Alike<Drink>[] {
  const { catalog } = book;
  const me = profileOf(drink.house, catalog);
  const alike: Alike<Drink>[] = [];
  for (const one of book.drinks) {
    if (one.id === drink.id || one.hidden) continue;
    const it = profileOf(one.house, catalog);
    const families = drink.families.filter((family) => one.families.includes(family));
    const known = drink.families.length + one.families.length;
    const score = total(WEIGHTS, {
      base: me.base && it.base ? nearness(me.base, it.base, catalog) : me.base || it.base ? 0 : undefined,
      families: known ? (2 * families.length) / known : undefined,
      ingredients: ingredientsAlike(me.things, it.things, catalog),
      tastes: cosine(me.tastes, it.tastes),
    });
    if (score < ENOUGH) continue;
    const root = me.base && it.base ? catalog.root(me.base) : undefined;
    const base = root && root.id === catalog.root(it.base!)?.id ? root : undefined;
    // What is named as the base isn't named again.
    const things = me.things.filter((id) => it.things.includes(id) && catalog.root(id) !== base);
    const why = [
      base ? t("like.base", { name: catalog.inline(base.id) }) : "",
      ...families.slice(0, 1).map((family) => t(`family.${family}` as Key)),
      things.length ? t("like.with", { names: things.slice(0, 2).map((id) => catalog.inline(id)).join(", ") }) : sharedTastes(me.tastes, it.tastes),
    ];
    alike.push({ one, score, why: why.filter(Boolean).join(" · ") });
  }
  return alike.sort((a, b) => b.score - a.score);
}

/** What a drink's page shows: not its own riffs or what it is a riff of, which have a place of their own there. */
export function moreLike(drink: Drink, book: Cookbook): Alike<Drink>[] {
  return drinksLike(drink, book)
    .filter(({ one }) => one.id !== drink.riff_of && one.riff_of !== drink.id)
    .slice(0, MOST);
}

/** Of these items, the ones most like this one, among what is served the same way: a beer to a beer. */
export function itemsLike(item: Item, others: Item[], catalog: Catalog): Alike<Item>[] {
  const group = groupOf(catalog.get(item.ingredient_id)?.kind);
  const abv = (one: Item) => one.abv ?? catalog.abv(one.ingredient_id);
  const [mine, percent] = [catalog.tastes(item.ingredient_id) ?? {}, abv(item)];
  const alike: Alike<Item>[] = [];
  for (const one of others) {
    if (one.id === item.id || groupOf(catalog.get(one.ingredient_id)?.kind) !== group) continue;
    const [its, other] = [catalog.tastes(one.ingredient_id) ?? {}, abv(one)];
    const score = total(SERVED, {
      style: nearness(item.ingredient_id, one.ingredient_id, catalog),
      tastes: cosine(mine, its),
      // Half as strong again is as far apart as it gets.
      strength: percent == null || other == null ? undefined : Math.max(0, 1 - (2 * Math.abs(percent - other)) / Math.max(percent, other, 1)),
    });
    if (score < ENOUGH) continue;
    const line = catalog.line(one.ingredient_id).map(({ id }) => id);
    const style = catalog.line(item.ingredient_id).find(({ id }) => line.includes(id));
    alike.push({ one, score, why: [style?.name, sharedTastes(mine, its)].filter(Boolean).join(" · ") });
  }
  return alike.sort((a, b) => b.score - a.score).slice(0, MOST);
}

/** For the filter in Tonight: how alike each drink is to the chosen one. Undefined: none is chosen, or it is gone. */
export function likeFilter(id: string, book: Cookbook): Map<string, number> | undefined {
  const drink = id ? book.drink(id) : undefined;
  return drink && new Map(drinksLike(drink, book).map(({ one, score }) => [one.id, score]));
}
