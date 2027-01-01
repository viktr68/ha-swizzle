import type en from "../en/unit.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "{n} ml",
  cl: "{n} cl",
  oz: "{n} oz",
  dash: { one: "{n} dash", other: "{n} dashes" },
  drop: { one: "{n} druppel", other: "{n} druppels" },
  barspoon: { one: "{n} barlepel", other: "{n} barlepels" },
  tsp: "{n} tl",
  tbsp: "{n} el",
  piece: "{n}",
  slice: { one: "{n} schijfje", other: "{n} schijfjes" },
  wedge: { one: "{n} partje", other: "{n} partjes" },
  twist: { one: "{n} reepje schil", other: "{n} reepjes schil" },
  leaf: { one: "{n} blaadje", other: "{n} blaadjes" },
  sprig: { one: "{n} takje", other: "{n} takjes" },
  pinch: { one: "{n} snufje", other: "{n} snufjes" },
  top_up: "aanvullen",
  rinse: "omspoelen",
  g: "{n} g",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz", "dash", "piece", "g"];
