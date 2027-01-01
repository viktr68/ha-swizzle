import type en from "../en/unitName.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "ml",
  cl: "cl",
  oz: "oz",
  dash: "spruzzi",
  drop: "gocce",
  barspoon: "cucchiaini da bar",
  tsp: "cucchiaini",
  tbsp: "cucchiai",
  piece: "pezzi",
  slice: "fettine",
  wedge: "spicchi",
  twist: "scorze",
  leaf: "foglie",
  sprig: "rametti",
  pinch: "pizzichi",
  top_up: "a colmare",
  rinse: "per sciacquare il bicchiere",
  g: "grammi",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz"];
