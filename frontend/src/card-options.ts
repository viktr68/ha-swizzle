// What a dashboard card's settings mean (SPEC §7a). An option that isn't set, or that no longer says
// anything, keeps the card useful. No drawing here.

import type { Batch, Item, SwizzleData } from "./api.ts";
import { ALL, inUse } from "./model.ts";
import type { Filter } from "./recipes.ts";

export interface CardConfig {
  type: string;
  title?: string;
  /** A bar's id. Not set: every bar in use. */
  bar?: string;
  /** Everything about a third larger, for a tablet on the wall. */
  large?: boolean;
}
/** Which drinks a card is about; nothing set: all of them. */
export interface FilterConfig extends CardConfig {
  occasion?: string;
  /** One of the household's collections, by id. */
  collection?: string;
  alcohol_free?: boolean;
  /** The viewer's own. */
  favourites?: boolean;
}
export interface TonightConfig extends FilterConfig {
  view?: "list" | "tiles";
  /** At most this many drinks, then "and 9 more". */
  rows?: number;
  /** Also what is served as it is. */
  show_served?: boolean;
}
export interface MenuConfig extends CardConfig {
  menu?: string;
  view?: "list" | "tiles";
  rows?: number;
  show_ingredients?: boolean;
}
export interface BarConfig extends CardConfig {
  show_past?: boolean;
  show_out?: boolean;
  show_low?: boolean;
  rows?: number;
}
/** Use these first, Buy next, Want to make and Last made. */
export interface FirstConfig extends CardConfig {
  rows?: number;
}
/** In the freezer. */
export interface FreezerConfig extends CardConfig {
  /** A place's id, or "none" for the batches alone. Not set: the place that is called a freezer. */
  place?: string;
}
export interface EveningConfig extends CardConfig {
  /** What guests asked for, with their names. */
  show_orders?: boolean;
  show_made?: boolean;
}
export const PICKS = ["day", "week"] as const;
export interface DrinkConfig extends FilterConfig {
  /** A new one each day or week, in place of `drink`. */
  pick?: (typeof PICKS)[number];
  drink?: string;
  /** Not set: the house version. */
  version?: string;
  show_ingredients?: boolean;
  show_steps?: boolean;
}

/** A part that shows unless it is switched off. */
export const on = (value: boolean | undefined): boolean => value !== false;

/** A card's settings as the filters of a search. An occasion there is no such thing as filters nothing. */
export function filterOf({ occasion, collection, alcohol_free, favourites }: FilterConfig, occasions: string[]): Filter {
  return {
    ...(occasion && occasions.includes(occasion) && { occasion }),
    ...(collection && { collection }),
    ...(alcohol_free && { family: "non_alcoholic" }),
    ...(favourites && { favourite: true }),
  };
}

/** The number of the day, or of the week from Monday, where the home is. */
export function periodOf(pick: (typeof PICKS)[number], now: Date, timeZone?: string): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  const of = (type: string) => Number(parts.find((one) => one.type === type)!.value);
  const day = Date.UTC(of("year"), of("month") - 1, of("day")) / 86400000;
  // Day 0, in 1970, was a Thursday.
  return pick === "day" ? day : Math.floor((day + 3) / 7);
}

/** Spreads what differs in one letter far apart (FNV-1a, stirred once more). */
function chance(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

/** How far back the picks are followed, so that no two in a row are the same. */
const BACK = 64;

/**
 * The one whose turn it is. It follows from the period and the ids alone, whatever their order, and one that comes
 * or goes seldom changes whose turn it is.
 */
export function turnOf(ids: string[], period: number): string | undefined {
  if (ids.length < 2) return ids[0];
  let last = "";
  for (let at = (Math.floor(period / BACK) - 1) * BACK; at <= period; at++) {
    let [best, least] = ["", Infinity];
    for (const id of ids) {
      if (id === last) continue;
      const one = chance(`${at}/${id}`);
      if (one < least || (one === least && id < best)) [best, least] = [id, one];
    }
    last = best;
  }
  return last;
}

/** What there is of a bar, or of every bar in use, such as evenings and orders. */
export function atBar<T extends { bar_id: string | null }>(data: SwizzleData, choice: string, all: T[]): T[] {
  const used = new Set(inUse(data).map((bar) => bar.id));
  return all.filter((one) => one.bar_id !== null && (choice === ALL ? used.has(one.bar_id) : one.bar_id === choice));
}

/** The bar a card is for: what to look at, or why there is nothing to show. */
export type Place = { choice: string } | { away: string } | { gone: true };
export function placeOf(data: SwizzleData, id: string | undefined): Place {
  const used = inUse(data);
  if (!id || id === ALL) return { choice: used.length === 1 ? used[0].id : ALL };
  const bar = data.bars.find((one) => one.id === id);
  if (!bar) return { gone: true };
  return bar.away ? { away: bar.name } : { choice: bar.id };
}

/** What Swizzle calls the freezer in each of its languages (`locations` in data/names), and words close to those. */
const FREEZERS = ["freezer", "frys", "frysen", "congelador", "gefrierfach", "gefrierschrank", "tiefkühler", "congélateur", "congelatore", "vriezer", "vriesvak"];
export const NO_PLACE = "none";

/** The place that is the freezer: the one picked, else the first that is called that (SPEC §7a). A picked one that is gone counts as not picked. */
export function freezerOf(places: { id: string; name: string }[], picked: string | undefined): string | undefined {
  if (picked === NO_PLACE) return undefined;
  return (places.find((one) => one.id === picked) ?? places.find((one) => FREEZERS.includes(one.name.trim().toLocaleLowerCase())))?.id;
}

/** What is mixed ahead and stands in the freezer, or that nobody has said the place of; without a freezer all of it. The oldest first. */
export function frozenBatches(data: SwizzleData, choice: string, freezer: string | undefined): Batch[] {
  const used = new Set(inUse(data).map((bar) => bar.id));
  return data.batches
    .filter((one) => one.left && (one.bar_id === null || (choice === ALL ? used.has(one.bar_id) : one.bar_id === choice)) && (!freezer || !one.location || one.location === freezer))
    .sort((a, b) => a.made_on.localeCompare(b.made_on));
}

/** The bottles and the rest that stand in the freezer. */
export function frozenItems(data: SwizzleData, choice: string, freezer: string | undefined): Item[] {
  if (!freezer) return [];
  const used = new Set(inUse(data).map((bar) => bar.id));
  return data.items.filter((one) => one.location === freezer && one.status !== "out" && (one.bar_id === null || (choice === ALL ? used.has(one.bar_id) : one.bar_id === choice)));
}

/** The first of a list, and how many are left out. One left out would take the same room as saying so. */
export function cut<T>(list: T[], rows: number | undefined): { shown: T[]; more: number } {
  const most = Math.floor(Number(rows));
  if (!(most > 0) || list.length <= most + 1) return { shown: list, more: 0 };
  return { shown: list.slice(0, most), more: list.length - most };
}

export const BAR_PARTS = ["past", "out", "low"] as const;

/** What is past its best, has run out or runs low at a bar, with what all bars share. */
export function statusItems(data: SwizzleData, choice: string, part: (typeof BAR_PARTS)[number]): Item[] {
  const used = new Set(inUse(data).map((bar) => bar.id));
  return data.items.filter((item) => (part === "past" ? data.fresh[item.id]?.state === "past" : item.status === part) && (item.bar_id === null || (choice === ALL ? used.has(item.bar_id) : item.bar_id === choice)));
}
