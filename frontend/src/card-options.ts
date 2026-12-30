// What a dashboard card's settings mean (SPEC §7a). An option that isn't set, or that no longer says
// anything, keeps the card useful. No drawing here.

import type { Item, SwizzleData } from "./api.ts";
import { ALL, inUse } from "./model.ts";

export interface CardConfig {
  type: string;
  title?: string;
  /** A bar's id. Not set: every bar in use. */
  bar?: string;
}
export interface TonightConfig extends CardConfig {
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
/** Use these first. */
export interface FirstConfig extends CardConfig {
  rows?: number;
}
export interface DrinkConfig extends CardConfig {
  drink?: string;
  /** Not set: the house version. */
  version?: string;
  show_ingredients?: boolean;
  show_steps?: boolean;
}

/** A part that shows unless it is switched off. */
export const on = (value: boolean | undefined): boolean => value !== false;

/** The bar a card is for: what to look at, or why there is nothing to show. */
export type Place = { choice: string } | { away: string } | { gone: true };
export function placeOf(data: SwizzleData, id: string | undefined): Place {
  const used = inUse(data);
  if (!id || id === ALL) return { choice: used.length === 1 ? used[0].id : ALL };
  const bar = data.bars.find((one) => one.id === id);
  if (!bar) return { gone: true };
  return bar.away ? { away: bar.name } : { choice: bar.id };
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
