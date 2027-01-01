import type en from "../en/unitName.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "ml",
  cl: "cl",
  oz: "oz",
  dash: "dashes",
  drop: "druppels",
  barspoon: "barlepels",
  tsp: "tl",
  tbsp: "el",
  piece: "stuks",
  slice: "schijfjes",
  wedge: "partjes",
  twist: "reepjes schil",
  leaf: "blaadjes",
  sprig: "takjes",
  pinch: "snufjes",
  top_up: "aanvullen",
  rinse: "glas omspoelen",
  g: "gram",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz", "dash"];
