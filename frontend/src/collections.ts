// Collections (SPEC §4, Collection): which drinks are shown of one, and in which order. No drawing here.

import type { Collection, SwizzleData } from "./api.ts";
import { byName } from "./model.ts";
import type { Cookbook, Drink } from "./recipes.ts";

export const collectionsOf = (data: SwizzleData): Collection[] => [...data.collections].sort(byName);

/** Those a drink is in. */
export const collectionsWith = (data: SwizzleData, drinkId: string): Collection[] => collectionsOf(data).filter((one) => one.drink_ids.includes(drinkId));

/** The drinks to show, in the collection's order: a hidden one stays in it and isn't shown. */
export const drinksIn = (ids: string[], book: Cookbook): Drink[] => ids.flatMap((id) => book.drink(id) ?? []).filter((drink) => !drink.hidden);

/** A drink moved up or down past the next one that is shown. Those that are hidden stay where they are. */
export function moved(ids: string[], id: string, by: 1 | -1, book: Cookbook): string[] {
  const shown = drinksIn(ids, book).map((drink) => drink.id);
  const other = shown[shown.indexOf(id) + by];
  if (!shown.includes(id) || other === undefined) return ids;
  return ids.map((one) => (one === id ? other : one === other ? id : one));
}

/** A filter that was kept while its collection was deleted: it would hide everything, and not be there to turn off. */
export const isGone = (id: string, data: SwizzleData): boolean => !!id && !data.collections.some((one) => one.id === id);
