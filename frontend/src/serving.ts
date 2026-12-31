// How cold something is best served, whether where it stands suits it, and when it freezes (SPEC §6c, §7d). The
// same sums as serving.py: tests/fixtures/serving.json is what both must give. All in °C. No drawing here.

import type { Hass, Item, Range } from "./api.ts";
import { language } from "./i18n/index.ts";
import type { Catalog } from "./model.ts";
import { ALCOHOLIC } from "./recipes.ts";

export type Suits = "right" | "bit_cold" | "cold" | "bit_warm" | "warm";

/** °C outside the range that is still just right, and that is only a little off. */
const NEAR = 1;
const A_BIT = 5;

/** Where a mixture of water and alcohol begins to freeze: °C by %. A straight line between. */
const FREEZES = [[0, 0], [10, -4], [20, -9], [30, -15], [40, -23], [50, -32], [60, -37], [70, -48], [80, -59]];
/** A freezer without a sensor. */
export const FREEZER = -18;
/** How far below that it has to be before anything is said of it: sugar lowers it a little. */
const FROZEN = 2;

export function suits([low, high]: Range, at: number): Suits {
  if (at < low - NEAR) return at >= low - A_BIT ? "bit_cold" : "cold";
  if (at > high + NEAR) return at <= high + A_BIT ? "bit_warm" : "warm";
  return "right";
}

export function freezesAt(abv: number): number {
  for (let i = 1; i < FREEZES.length; i++) {
    const [[weak, first], [strong, last]] = [FREEZES[i - 1], FREEZES[i]];
    if (abv <= strong) return first + ((abv - weak) / (strong - weak)) * (last - first);
  }
  return FREEZES[FREEZES.length - 1][1];
}

/** Whether something would freeze where it stands. No, when nobody knows how strong it is. */
export function canFreeze(item: Pick<Item, "abv" | "ingredient_id">, at: number, catalog: Catalog): boolean {
  const abv = item.abv ?? catalog.abv(item.ingredient_id);
  if (abv === null && ALCOHOLIC.includes(catalog.get(item.ingredient_id)?.kind ?? "")) return false;
  return at <= freezesAt(abv ?? 0) - FROZEN;
}

// --- In Home Assistant's unit ---------------------------------------------------

export type Degrees = "°C" | "°F";
export const degreesOf = (hass: Pick<Hass, "config">): Degrees => (hass.config?.unit_system?.temperature === "°F" ? "°F" : "°C");

export const fromC = (celsius: number, unit: Degrees): number => (unit === "°F" ? celsius * 1.8 + 32 : celsius);
/** As the server keeps it: to a tenth. */
export const toC = (shown: number, unit: Degrees): number => Math.round((unit === "°F" ? (shown - 32) / 1.8 : shown) * 10) / 10;
/** As it stands in a field: to a half. */
export const toField = (celsius: number, unit: Degrees): number => Math.round(fromC(celsius, unit) * 2) / 2;

// In whole degrees: neither the sensor nor the bottle is more exact than that. Never "-0".
const whole = (celsius: number, unit: Degrees): string => (Math.round(Number(fromC(celsius, unit).toFixed(6))) || 0).toLocaleString(language());
export const degrees = (celsius: number, unit: Degrees): string => `${whole(celsius, unit)}\u00a0${unit}`;
/** "7–13 °C" */
export const rangeText = ([low, high]: Range, unit: Degrees): string => `${whole(low, unit)}–${degrees(high, unit)}`;
