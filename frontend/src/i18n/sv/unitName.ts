import type en from "../en/unitName.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "ml",
  cl: "cl",
  oz: "oz",
  dash: "stänk",
  drop: "droppar",
  barspoon: "barskedar",
  tsp: "tsk",
  tbsp: "msk",
  piece: "stycken",
  slice: "skivor",
  wedge: "klyftor",
  twist: "remsor skal",
  leaf: "blad",
  sprig: "kvistar",
  pinch: "nypor",
  top_up: "fyll upp",
  rinse: "skölj glaset",
  g: "gram",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz"];
