// How long things keep, in words (SPEC §6b). The server has worked it out (fresh.py). No drawing here.

import type { Fresh, Item, SwizzleData } from "./api.ts";
import { language, t, type Key } from "./i18n/index.ts";
import { itemName, type Catalog } from "./model.ts";

export const showDate = (day: string): string =>
  new Date(`${day}T12:00:00`).toLocaleDateString(language(), { day: "numeric", month: "short", year: "numeric" });

const DAY = 24 * 3600 * 1000;

/** How long ago a day was, in the largest unit that still says something: "8 days ago", "4 months ago". */
export function ago(day: string, now = new Date()): string {
  const [year, month, date] = day.split("-").map(Number);
  // Whole days on the calendar, so summer time makes no difference.
  const days = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(year, month - 1, date)) / DAY);
  const say = new Intl.RelativeTimeFormat(language(), { numeric: "auto" });
  if (days < 14) return say.format(-days, "day");
  if (days < 60) return say.format(-Math.floor(days / 7), "week");
  if (days < 730) return say.format(-Math.floor(days / 30.44), "month");
  return say.format(-Math.floor(days / 365.25), "year");
}

/** Kinds that are as often made at home as opened. */
const isMade = (item: Item, catalog: Catalog): boolean => ["syrup", "juice"].includes(catalog.get(item.ingredient_id)?.kind ?? "");

/** What its last good day comes from: "opened 4 months ago", "best before 9 Jan 2027". */
export function reason(item: Item, fresh: Fresh, catalog: Catalog, now?: Date): string {
  if (fresh.why === "best_before") return t("fresh.bestBefore", { date: showDate(fresh.until!) });
  if (fresh.why === "bought") return t("fresh.bought", { ago: ago(item.bought_on!, now) });
  if (fresh.why === "opened") return t(item.homemade ? "homemade.ago" : isMade(item, catalog) ? "fresh.made" : "fresh.opened", { ago: ago(item.opened_on!, now) });
  return "";
}

/** The items that are past their best, each with why: "sweet vermouth, opened 4 months ago; limes, bought 3 weeks ago". */
export function pastList(ids: string[], data: SwizzleData, catalog: Catalog, now?: Date): string {
  return ids
    .flatMap((id) => {
      const [item, fresh] = [data.items.find((one) => one.id === id), data.fresh[id]];
      if (!item || !fresh) return [];
      const name = item.label ? itemName(item, catalog) : catalog.inline(item.ingredient_id);
      return [t("fresh.one", { name, reason: reason(item, fresh, catalog, now) })];
    })
    .join("; ");
}

/**
 * What the one-tap button says (SPEC §6b); undefined: there is no use for one. It is there when the day
 * it counts from isn't known, and for a new one when this one is past its best or close to it.
 */
export function beginText(item: Item, fresh: Fresh | undefined, catalog: Catalog): string | undefined {
  if (!fresh?.days || item.status === "out") return undefined;
  const known = fresh.from === "opened" ? item.opened_on : item.bought_on;
  if (known && !fresh.state) return undefined;
  const key: Key = fresh.from === "bought" ? "fresh.boughtToday" : known && item.spares ? "fresh.openedNew" : item.homemade ? "homemade.today" : isMade(item, catalog) ? "fresh.madeToday" : "fresh.openedToday";
  return t(key);
}
