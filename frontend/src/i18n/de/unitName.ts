import type en from "../en/unitName.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "ml",
  cl: "cl",
  oz: "oz",
  dash: "Spritzer",
  drop: "Tropfen",
  barspoon: "Barlöffel",
  tsp: "TL",
  tbsp: "EL",
  piece: "Stück",
  slice: "Scheiben",
  wedge: "Spalten",
  twist: "Zesten",
  leaf: "Blätter",
  sprig: "Zweige",
  pinch: "Prisen",
  top_up: "auffüllen",
  rinse: "Glas ausschwenken",
  g: "Gramm",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz"];
