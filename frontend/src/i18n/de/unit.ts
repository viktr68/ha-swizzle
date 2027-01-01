import type en from "../en/unit.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "{n} ml",
  cl: "{n} cl",
  oz: "{n} oz",
  dash: { one: "{n} Spritzer", other: "{n} Spritzer" },
  drop: { one: "{n} Tropfen", other: "{n} Tropfen" },
  barspoon: { one: "{n} Barlöffel", other: "{n} Barlöffel" },
  tsp: "{n} TL",
  tbsp: "{n} EL",
  piece: "{n}",
  slice: { one: "{n} Scheibe", other: "{n} Scheiben" },
  wedge: { one: "{n} Spalte", other: "{n} Spalten" },
  twist: { one: "{n} Zeste", other: "{n} Zesten" },
  leaf: { one: "{n} Blatt", other: "{n} Blätter" },
  sprig: { one: "{n} Zweig", other: "{n} Zweige" },
  pinch: { one: "{n} Prise", other: "{n} Prisen" },
  top_up: "auffüllen",
  rinse: "ausschwenken",
  g: "{n} g",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz", "piece", "g"];
