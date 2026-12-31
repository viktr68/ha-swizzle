// Amounts: stored as entered, converted only to be shown (SPEC §9). No drawing here.

import type { Measure, Weight } from "./api.ts";
import { language } from "./i18n/index.ts";

/** The bartender's ounce, which bar measures are marked in: 30 ml, not 29.57. */
const ML: Record<Measure, number> = { ml: 1, cl: 10, oz: 30 };
export const isMeasure = (unit: string): unit is Measure => unit in ML;

/** Units that say what to do instead of how much. */
export const hasAmount = (unit: string): boolean => unit !== "top_up" && unit !== "rinse";

/** Without the dust that floating point leaves: 0.1 + 0.2 is 0.3. */
const clean = (n: number): number => Math.round(n * 1e4) / 1e4;

export interface Amount {
  amount: number | null;
  unit: string;
}

/**
 * An amount as this household measures it, for so many times the recipe. In the unit it was written in
 * it is exactly as written. cl and ml are the same measure written in two ways, so nothing is rounded
 * between them either. Anything else is rounded to what a bar measure can show, and never to nothing.
 */
export function shown({ amount, unit }: Amount, to: Measure, times = 1): Amount {
  if (amount === null) return { amount, unit };
  const total = clean(amount * times);
  if (!isMeasure(unit) || unit === to) return { amount: total, unit };
  const ml = total * ML[unit];
  if (unit !== "oz" && to !== "oz") return { amount: clean(ml / ML[to]), unit: to };
  // 2.5 ml, so that every quarter of an ounce is exact: ¾ oz is 22.5 ml.
  const step = to === "oz" ? ML.oz / 4 : 2.5;
  return { amount: clean((Math.max(1, Math.round(clean(ml / step))) * step) / ML[to]), unit: to };
}

// --- An amount in a form (SPEC §9) ---

/** An amount being edited, as it stands in the form. */
export interface Entry {
  text: string;
  unit: string;
  /** What the text was converted from, and what is saved. None once a number is typed: then the text is the amount. */
  written?: Amount;
}

/** The amount to save. One that can't be read yet counts as none. */
export const entered = ({ text, unit, written }: Entry): Amount =>
  !hasAmount(unit) ? { amount: null, unit } : (written ?? { amount: parseAmount(text) ?? null, unit });

/** The same amount in another measure. What isn't measured, such as dashes, stays as it is. */
export function converted(entry: Entry, to: Measure): Entry {
  if (!isMeasure(entry.unit)) return entry;
  const written = entered(entry);
  if (written.amount === null) return { text: entry.text, unit: to };
  const { amount, unit } = shown(written, to);
  return { text: showNumber(amount!, unit), unit, written };
}

/** A line of a recipe as the form opens with it. */
export const entry = ({ amount, unit }: Amount, to: Measure): Entry =>
  converted({ text: amount === null ? "" : showNumber(amount, unit), unit, written: { amount, unit } }, to);

/** Another unit picked for one line. A number just typed stays: then it is the unit that is put right. */
export const withUnit = (one: Entry, unit: string): Entry =>
  one.written && isMeasure(one.unit) && isMeasure(unit) ? converted(one, unit) : { text: one.text, unit };

/** Roughly how many ml an amount is, for the estimated strength. Dry and solid things have none. */
const ROUGHLY: Record<string, number> = { ...ML, dash: 1, drop: 0.05, barspoon: 5, tsp: 5, tbsp: 15, rinse: 2, top_up: 60 };
export const roughMl = ({ amount, unit }: Amount): number => (hasAmount(unit) ? (amount ?? 0) : 1) * (ROUGHLY[unit] ?? 0);

/** Two amounts that are the same, whatever they are written in. */
export const sameAmount = (a: Amount, b: Amount): boolean =>
  a.unit === b.unit ? a.amount === b.amount : isMeasure(a.unit) && isMeasure(b.unit) && clean((a.amount ?? 0) * ML[a.unit]) === clean((b.amount ?? 0) * ML[b.unit]);

// --- What is left in a bottle, and what it weighs (SPEC §6a, §9) ---

/** ml in what the household measures in, finer than a recipe: to a ml, or a tenth of a cl or an ounce. */
export const fromMl = (ml: number, to: Measure): number => (to === "ml" ? Math.round(ml) : Math.round((ml / ML[to]) * 10) / 10);
/** The same, where an amount was set in this measure or another: 40 ml is 1.33 oz. */
export const toStep = (ml: number, to: Measure): number => Math.round((ml / ML[to]) * 100) / 100;
export const toMl = (n: number, from: Measure): number => clean(n * ML[from]);

/** An ounce on a scale, in grams. Not the ounce of a recipe. */
const OUNCE = 28.349523125;
/** Grams in what the household weighs in: whole grams, or hundredths of an ounce. */
export const fromGrams = (grams: number, to: Weight): number => (to === "g" ? Math.round(grams) : Math.round((grams / OUNCE) * 100) / 100);
export const toGrams = (n: number, from: Weight): number => (from === "g" ? n : n * OUNCE);

const FRACTIONS: [number, string][] = [[1 / 8, "⅛"], [1 / 4, "¼"], [1 / 3, "⅓"], [1 / 2, "½"], [2 / 3, "⅔"], [3 / 4, "¾"]];

/** A number the way it is read off a bar measure: 22,5 ml in Swedish, but ¾ oz and ½ slice. */
export function showNumber(n: number, unit: string): string {
  if (unit !== "ml" && unit !== "cl") {
    const whole = Math.floor(n);
    const fraction = FRACTIONS.find(([value]) => Math.abs(n - whole - value) < 0.004);
    if (fraction) return `${whole || ""}${fraction[1]}`;
  }
  return n.toLocaleString(language(), { maximumFractionDigits: 2, useGrouping: false });
}

/** What was typed as an amount: "22,5", "1.5", "3/4", "1 1/2", "1½". Undefined when it isn't one. */
export function parseAmount(typed: string): number | undefined {
  let text = typed.trim().replace(",", ".").replace("⁄", "/");
  for (const [value, sign] of FRACTIONS) if (text.endsWith(sign)) text = `${text.slice(0, -1).trim() || 0} ${value}`;
  const match = /^(?:(\d+)\s+)?(\d*\.?\d+|\d+\.)(?:\/(\d+))?$/.exec(text);
  if (!match) return undefined;
  const n = clean(Number(match[1] ?? 0) + Number(match[2]) / Number(match[3] ?? 1));
  // "1 5" is a slip, not six.
  const slip = match[1] !== undefined && match[3] === undefined && Number(match[2]) >= 1;
  return n > 0 && Number.isFinite(n) && !slip ? n : undefined;
}
