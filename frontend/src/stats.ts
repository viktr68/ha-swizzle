// What Stats and Your year say (SPEC §7c), named and worked out from what the server counted. No drawing here.

import type { DrinkRef, Hass, Measure, Stats, SwizzleData } from "./api.ts";
import { language, nameOf, t } from "./i18n/index.ts";
import { TASTES, type Taste } from "./model.ts";
import { differences, type Cookbook, type Version } from "./recipes.ts";

/** A drink as it is called now, else as it was when it was deleted. */
export const drinkName = (one: DrinkRef, book: Cookbook): string => book.drink(one.drink_id)?.name ?? one.name ?? t("log.someone");

/** The same for a version. */
export const versionName = ({ version_id, name }: { version_id: string | null; name: string | null }, book: Cookbook): string =>
  book.version(version_id)?.name ?? name ?? nameOf("versions", "classic");

/** Stars as they are written: with one decimal at most. */
export const starsText = (stars: number): string => stars.toLocaleString(language(), { maximumFractionDigits: 1 });
/** Whether no version won: the two best have the same figure on the screen. */
export const isEven = ({ versions }: Stats["won"][number]): boolean => starsText(versions[0].stars) === starsText(versions[1].stars);

/** Less apart than this (of 3) isn't worth a word. */
const APART = 0.15;

export interface TasteRow {
  taste: Taste;
  high: number;
  rest: number;
}

/** Each taste in what the viewer rates high and in the rest. What is in neither is left out. */
export function tasteRows({ high, rest }: Stats["taste"]): TasteRow[] {
  return TASTES.map((taste) => ({ taste, high: high?.tastes[taste] ?? 0, rest: rest?.tastes[taste] ?? 0 })).filter((one) => one.high >= 0.01 || one.rest >= 0.01);
}

/** What there is more of and what less of in what is rated high, the most telling first. */
export function apart(rows: TasteRow[]): { more: Taste[]; less: Taste[] } {
  const by = (sign: number) =>
    rows
      .map(({ taste, high, rest }) => ({ taste, much: sign * (high - rest) }))
      .filter((one) => one.much >= APART)
      .sort((a, b) => b.much - a.much)
      .slice(0, 3)
      .map((one) => one.taste);
  return { more: by(1), less: by(-1) };
}

export interface Changed {
  version: Version;
  from: Version;
  changes: string[];
}

/** Of the versions made in a year, the one with the most that differs from what it is based on, else from the
 *  drink's first version. Of two as different, the one made first. */
export function changedMost(ids: string[], book: Cookbook, measure: Measure): Changed | undefined {
  let most: Changed | undefined;
  for (const id of ids) {
    const version = book.version(id);
    const from = version && (book.version(version.based_on) ?? book.drink(version.drink_id)?.classic);
    if (!version || !from || from === version) continue;
    const changes = differences(from, version, book, measure);
    if (changes.length > (most?.changes.length ?? 0)) most = { version, from, changes };
  }
  return most;
}

/** The year to offer a look back at outside Stats: the one that is on, in December, where the home is. */
export function yearNow(data: SwizzleData, hass: Hass, now = new Date()): number | undefined {
  const at = (moment: Date) => {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: hass.config?.time_zone, year: "numeric", month: "numeric" }).formatToParts(moment);
    return { year: Number(parts.find((one) => one.type === "year")!.value), month: Number(parts.find((one) => one.type === "month")!.value) };
  };
  const today = at(now);
  if (today.month !== 12) return undefined;
  return [...data.pours.map((one) => one.made_on), ...data.evenings.map((one) => one.started_at)].some((moment) => at(new Date(moment)).year === today.year) ? today.year : undefined;
}
