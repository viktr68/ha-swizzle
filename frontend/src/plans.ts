// Evenings that are prepared, and what to buy for them (SPEC §7e). No drawing here.

import type { Buy, MenuEntry, Plan, PlanEntry, SwizzleData } from "./api.ts";
import { sizeUnit } from "./batch.ts";
import { showDate } from "./freshness.ts";
import { language } from "./i18n/index.ts";
import { dayOf, toField } from "./log.ts";
import { clock, entryKey } from "./menus.ts";
import { amountText } from "./recipes.ts";
import { fromMl } from "./units.ts";

/** As plans.py has it. */
export const MOST_GUESTS = 200;
export const MOST_OF_ONE = 1000;

export const planName = (plan: Plan): string => plan.name ?? showDate(dayOf(plan.starts_at));
/** The day isn't said twice when it is what it is called. */
export const planTime = (plan: Plan): string => [plan.name === null ? "" : showDate(dayOf(plan.starts_at)), clock(plan.starts_at)].filter(Boolean).join(" ");
export const planBar = (plan: Plan, data: SwizzleData): string => data.bars.find((bar) => bar.id === plan.bar_id)?.name ?? plan.gone?.bar ?? "";

/** The next one first. */
export const plansOf = (data: SwizzleData): Plan[] => [...data.plans].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));

/** Those that are for today or later: one that nobody started is over. */
export const comingPlans = (plans: Plan[], now = new Date()): Plan[] => plans.filter((one) => isToday(one, now) || Date.parse(one.starts_at) > now.getTime());

export const isToday = (plan: Plan, now = new Date()): boolean => dayOf(plan.starts_at) === dayOf(now.toISOString());

/** What a new one starts with, for a date and time field: the next seven o'clock in the evening. */
export function nextEvening(now = new Date()): string {
  const at = new Date(now);
  at.setHours(19, 0, 0, 0);
  if (at <= now) at.setDate(at.getDate() + 1);
  return toField(at.toISOString());
}

/** A menu's entry as one of a prepared evening: one for each guest, and theirs to see. */
export const planned = ({ version_id, item_id, ingredient_id }: MenuEntry): PlanEntry => ({ version_id, item_id, ingredient_id, count: null, on_menu: true });

/** Those of a menu that aren't there yet, put after what is. */
export function withMenu(entries: PlanEntry[], menu: MenuEntry[]): PlanEntry[] {
  const has = new Set(entries.map(entryKey));
  return [...entries, ...menu.filter((one) => !has.has(entryKey(one))).map(planned)];
}

// --- What to buy -----------------------------------------------------------------

/** What tells one thing to buy from another. */
export const buyKey = (buy: Pick<Buy, "ingredient_id" | "item_id">): string => buy.item_id ?? buy.ingredient_id;

const GRAMS = { g: 1000, oz: 453.59237 };

/** So much ice, in whole kilos or pounds; less than one in grams. */
export function iceText(grams: number, weights: SwizzleData["settings"]["weights"]): string {
  const [n, unit] = weights === "g" && grams < 1000 ? [Math.ceil(grams / 100) * 100, "g"] : [Math.max(1, Math.ceil(grams / GRAMS[weights] - 0.001)), weights === "g" ? "kg" : "lb"];
  return `${n.toLocaleString(language())} ${unit}`;
}

/** How much to buy, short enough for a shopping list: "2 × 700 ml", "8", "900 ml", "16 sprigs". "" when nobody can say. */
export function buyText(buy: Buy, { settings }: Pick<SwizzleData, "settings">): string {
  if (buy.grams !== null) return iceText(buy.grams, settings.weights);
  if (buy.count !== null) {
    const n = buy.count.toLocaleString(language());
    const unit = sizeUnit(settings.units);
    return buy.size_ml === null ? n : `${n} × ${amountText({ amount: unit === "cl" ? buy.size_ml / 10 : buy.size_ml, unit })}`;
  }
  const units = Object.entries(buy.units).map(([unit, amount]) => (unit === "top_up" || unit === "rinse" ? "" : amountText({ amount, unit })));
  return [buy.ml === null ? "" : amountText({ amount: fromMl(buy.ml, settings.units), unit: settings.units }), ...units].filter(Boolean).join(" + ");
}

/** How much of it there is already: "2" when it is whole cans or bottles, "300 ml", or "" for none. */
export function leftText(buy: Buy, { settings }: Pick<SwizzleData, "settings">): string {
  const whole = buy.size_ml && buy.left_ml && buy.left_ml % buy.size_ml === 0 ? buy.left_ml / buy.size_ml : null;
  const count = buy.left_count || whole;
  if (count) return count.toLocaleString(language());
  return buy.left_ml ? amountText({ amount: fromMl(buy.left_ml, settings.units), unit: settings.units }) : "";
}

/** What the ticked ones ask the shopping list for. */
export function wantedOf(buys: Buy[], data: Pick<SwizzleData, "settings">): { item_ids: string[]; ingredient_ids: string[]; amounts: Record<string, string> } {
  const said = buys.map((buy) => [buyKey(buy), buyText(buy, data)]).filter(([, text]) => text);
  return {
    item_ids: buys.flatMap((buy) => buy.item_id ?? []),
    ingredient_ids: buys.flatMap((buy) => (buy.item_id === null ? buy.ingredient_id : [])),
    amounts: Object.fromEntries(said),
  };
}
