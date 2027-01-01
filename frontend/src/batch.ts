// Mixing a drink by the bottle: what goes in, how much, the water, and whether it freezes (SPEC §7d). The same
// sums as bottling.py: tests/fixtures/batches.json is what both must give. No drawing here.

import type { Batch, Item, Line, Measure, ServedHow } from "./api.ts";
import { language, t, type Key } from "./i18n/index.ts";
import type { Catalog } from "./model.ts";
import { degrees, FREEZER, freezesAt, type Degrees } from "./serving.ts";
import { ALCOHOLIC, amountText, DILUTION, WITH_ICE, type Cookbook, type Version } from "./recipes.ts";
import { fromMl, roughMl } from "./units.ts";

/** What the sums need of a recipe: a version has it, and so has a batch. */
export type Recipe = Pick<Version, "lines" | "serves" | "method" | "ice"> & { glass?: string | null };

/** The bottles to pick from, in ml. */
export const SIZES = [500, 700, 750, 1000];
export const SERVED: ServedHow[] = ["straight", "ice", "usual"];
export const MOST_WATER = 0.4;
/** At the least, for what is poured cold: as for what is stirred. */
const COLD = 0.2;
export const MOST_DRINKS = 200;
/** How full a bottle gets, so there is room for what freezes. */
const FULL = 0.95;

const FRESH = ["juice", "mixer", "fresh", "pantry"];
const WATER = "water";
const HOT_GLASS = "heatproof";
/** Salt and pepper: they season the whole bottle as well, and don't go off. */
const pinch = (kind: string, line: Line): boolean => kind === "pantry" && line.unit === "pinch";

const measured = ({ unit }: Line): boolean => !["top_up", "rinse"].includes(unit) && roughMl({ amount: 1, unit }) > 0;

/** Whether a line goes in the bottle, waits, or waits unless somebody puts it in. */
export function where(line: Line, catalog: Catalog): "in" | "may" | "waits" {
  const kind = catalog.get(line.ingredient_id)?.kind ?? "";
  if (!line.how && pinch(kind, line)) return "may";
  if ((line.how && line.how !== "muddle") || !measured(line) || catalog.is(line.ingredient_id, "fizzy")) return "waits";
  if (ALCOHOLIC.includes(kind) || ["bitters", "syrup"].includes(kind) || line.ingredient_id === WATER) return line.optional ? "may" : "in";
  return FRESH.includes(kind) ? "may" : "waits";
}

/** Whether a bottle with this in it is for the same day. */
export function sameDay(line: Line, catalog: Catalog): boolean {
  const kind = catalog.get(line.ingredient_id)?.kind ?? "";
  return FRESH.includes(kind) && !pinch(kind, line);
}

/** Which lines go in the bottle, by their place in the recipe. */
export const goesIn = (recipe: Recipe, catalog: Catalog, byHand: number[] = []): number[] =>
  recipe.lines.flatMap((line, i) => {
    const place = where(line, catalog);
    return place === "in" || (place === "may" && byHand.includes(i)) ? [i] : [];
  });

const mixed = (recipe: Recipe): boolean => !["blend", "heat"].includes(recipe.method);
/** Two things or more that are measured, since one alone has a bottle already. */
const two = ({ lines }: Recipe, put: number[]): boolean =>
  new Set(put.map((i) => lines[i]).filter((line) => measured(line) && line.ingredient_id !== WATER).map((line) => line.ingredient_id)).size > 1;
/** Whether there is anything to mix days ahead, without what is fresh. */
const canKeep = (recipe: Recipe, catalog: Catalog): boolean => mixed(recipe) && two(recipe, goesIn(recipe, catalog));

/** What is put in by hand to begin with, for a drink that is only worth mixing ahead with what is fresh in it: a jug
 * for the same day, such as a Bloody Mary. Empty for any other drink. */
export function forTheDay(recipe: Recipe, catalog: Catalog): number[] {
  if (!mixed(recipe) || recipe.glass === HOT_GLASS || canKeep(recipe, catalog)) return [];
  const lines = recipe.lines.map((line, i) => ({ line, i, place: where(line, catalog) })).filter(({ line }) => !line.optional);
  const waits = lines.filter(({ place }) => place === "waits");
  // What is pressed in the glass makes the drink.
  if (waits.some(({ line }) => line.how === "muddle")) return [];
  const hand = lines.filter(({ place }) => place === "may").map(({ i }) => i);
  const put = goesIn(recipe, catalog, hand);
  const ml = (of: Line[]) => of.reduce((sum, line) => sum + roughMl(line), 0);
  // With more fizz than anything else there is little to win.
  return two(recipe, put) && ml(put.map((i) => recipe.lines[i])) >= ml(waits.map(({ line }) => line)) ? hand : [];
}

/** Whether there is anything to mix ahead, to keep or for the same day. */
export const canBatch = (recipe: Recipe, catalog: Catalog): boolean => canKeep(recipe, catalog) || forTheDay(recipe, catalog).length > 0;

/** How many ml of one drink are in the bottle, before the water. */
export const ofOne = ({ lines, serves }: Recipe, put: number[]): number => put.reduce((sum, i) => sum + roughMl(lines[i]), 0) / serves;

/** How much water to begin with, as a part of what is in the bottle: what the ice would have added. */
export function usualWater({ ice, method }: Recipe, served: ServedHow): number {
  if (served === "usual" || (ice === "none" && !WITH_ICE.includes(method))) return 0;
  // What is built gets most of its water in the glass, from ice that isn't there when it is poured cold.
  return served === "ice" ? DILUTION[method] / 2 : Math.max(DILUTION[method], COLD);
}

/** How it is served, to begin with: shaken when something waits that has to be shaken with it, else as the recipe has it. */
export function usualServed(recipe: Recipe, put: number[], catalog: Catalog): ServedHow {
  const waits = recipe.lines.some((line, i) => !put.includes(i) && !line.optional && !line.how && where(line, catalog) !== "in" && line.unit !== "top_up" && !catalog.is(line.ingredient_id, "fizzy"));
  if (waits && WITH_ICE.includes(recipe.method)) return "usual";
  return recipe.ice === "none" ? "straight" : "ice";
}

/** How many whole drinks a bottle holds, with the water in them. */
export const drinksIn = (size: number, each: number): number => (each ? Math.min(MOST_DRINKS, Math.floor((FULL * size) / each + 1e-6)) : 0);
/** The smallest bottle that holds so much; undefined when none of them does. */
export const bottleFor = (ml: number): number | undefined => SIZES.find((size) => FULL * size >= ml - 1e-6);

/** What counts as a line of the recipe among these items. */
function countsAs({ ingredient_id: id, item_id }: Line, items: Item[], catalog: Catalog): Item[] {
  const counts = new Set([id, ...catalog.beneath(id).counts.map((one) => one.id)]);
  return items.filter((one) => (item_id ? one.id === item_id : counts.has(one.ingredient_id)));
}

/** What is there at a bar to mix it from. */
export const atBar = (items: Item[], bar: string): Item[] => items.filter((one) => (one.status !== "out" || one.spares > 0) && [bar, null].includes(one.bar_id));

/** How strong it is in the bottle, water included. Undefined when that of something in it isn't known. By the
 * household's own bottles, `from`, where it can only be one strength; else by what is usual. */
export function strengthIn({ lines }: Recipe, put: number[], water: number, catalog: Catalog, from: Item[] = []): number | undefined {
  let [volume, alcohol] = [0, 0];
  for (const line of put.map((i) => lines[i])) {
    const own = new Set(countsAs(line, from, catalog).map((one) => one.abv ?? catalog.abv(one.ingredient_id)));
    const abv = own.size === 1 ? [...own][0] : catalog.abv(line.ingredient_id);
    if (abv === null && ALCOHOLIC.includes(catalog.get(line.ingredient_id)?.kind ?? "")) return undefined;
    const ml = roughMl(line);
    volume += ml;
    alcohol += ml * (abv ?? 0);
  }
  return volume ? alcohol / (volume * (1 + water)) : undefined;
}

/** What there is less of at a bar than the bottle takes, as far as is known, and how many ml of it there are. */
export function tooLittle({ lines, serves }: Recipe, put: number[], drinks: number, items: Item[], bar: string, catalog: Catalog): { id: string; left: number }[] {
  return put.flatMap((i) => {
    const id = lines[i].ingredient_id;
    const there = countsAs(lines[i], items, catalog).filter((one) => one.status !== "out" && [bar, null].includes(one.bar_id));
    // One that isn't kept track of may hold enough.
    if (!there.length || there.some((one) => one.remaining_ml === null)) return [];
    const left = there.reduce((sum, one) => sum + one.remaining_ml! + one.spares * (one.size_ml ?? 0), 0);
    return left < (roughMl(lines[i]) * drinks) / serves ? [{ id, left }] : [];
  });
}

/** What becomes of it at a temperature: °C from where it begins to freeze. At -18 °C that is 35 and 25 %. */
const [TO_SPARE, SLUSH] = [1, 6];
export function inFreezer(abv: number, at = FREEZER): "liquid" | "icy" | "fridge" {
  const colder = at - freezesAt(abv);
  return colder >= TO_SPARE ? "liquid" : colder >= -SLUSH ? "icy" : "fridge";
}

// --- In words ---------------------------------------------------------------

/** ml as the household measures: "94 ml", "3.2 oz". */
export const mlText = (ml: number, to: Measure): string => amountText({ amount: fromMl(ml, to), unit: to });
/** A bottle to buy is sold in ml or cl, also where drinks are measured in ounces. */
export const sizeUnit = (to: Measure): "ml" | "cl" => (to === "cl" ? "cl" : "ml");

export const percentText = (part: number): string => part.toLocaleString(language(), { style: "percent", maximumFractionDigits: 1 });

/** How strong it is in the bottle and what the freezer does to it, or that nobody knows. `real`: what the sensor
 * on its place shows, which is named then (SPEC §6c). Only below 0 °C: in a fridge the question is still what a
 * freezer would do. */
export function freezerText(abv: number | undefined, real?: { at: number; unit: Degrees }): { strength: string; advice: string } {
  if (abv === undefined) return { strength: "", advice: t("batch.unknown") };
  if (real && real.at >= 0) real = undefined;
  const what = inFreezer(abv, real?.at);
  const advice = real ? t(`batch.${what}At` as Key, { temperature: degrees(real.at, real.unit) }) : t(`batch.${what}` as Key);
  return { strength: Math.round(abv) ? t("batch.strength", { percent: Math.round(abv) }) : "", advice };
}

/** What is added for one drink from a batch: the lines that aren't in the bottle, for one. */
export function toAdd(batch: Pick<Batch, "lines" | "garnish" | "put" | "serves">): { lines: Line[]; garnish: Line[] } {
  const one = (line: Line): Line => (line.amount === null ? line : { ...line, amount: line.amount / batch.serves });
  return { lines: batch.lines.filter((_, i) => !batch.put.includes(i)).map(one), garnish: batch.garnish.map(one) };
}

/** What a batch is called: its drink, with the version when there is more than one. */
export function batchName(batch: Batch, book: Cookbook): { name: string; version: string } {
  const drink = book.drink(batch.drink_id);
  const version = book.version(batch.version_id);
  return { name: drink?.name ?? batch.gone?.drink ?? "", version: version ? (drink!.versions.length > 1 ? version.name : "") : (batch.gone?.version ?? "") };
}
