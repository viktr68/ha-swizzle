import type en from "../en/unit.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "{n} ml",
  cl: "{n} cl",
  oz: "{n} oz",
  dash: { one: "{n} trait", other: "{n} traits" },
  drop: { one: "{n} goutte", other: "{n} gouttes" },
  barspoon: { one: "{n} cuil. de bar", other: "{n} cuil. de bar" },
  tsp: "{n} c. à c.",
  tbsp: "{n} c. à s.",
  piece: "{n}",
  slice: { one: "{n} rondelle", other: "{n} rondelles" },
  wedge: { one: "{n} quartier", other: "{n} quartiers" },
  twist: { one: "{n} zeste", other: "{n} zestes" },
  leaf: { one: "{n} feuille", other: "{n} feuilles" },
  sprig: { one: "{n} brin", other: "{n} brins" },
  pinch: { one: "{n} pincée", other: "{n} pincées" },
  top_up: "pour compléter",
  rinse: "pour rincer",
  g: "{n} g",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz", "piece", "g"];
