import type en from "../en/unitName.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "ml",
  cl: "cl",
  oz: "oz",
  dash: "traits",
  drop: "gouttes",
  barspoon: "cuil. de bar",
  tsp: "c. à c.",
  tbsp: "c. à s.",
  piece: "pièces",
  slice: "rondelles",
  wedge: "quartiers",
  twist: "zestes",
  leaf: "feuilles",
  sprig: "brins",
  pinch: "pincées",
  top_up: "pour compléter",
  rinse: "pour rincer le verre",
  g: "grammes",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz"];
