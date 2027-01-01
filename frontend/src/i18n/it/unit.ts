import type en from "../en/unit.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "{n} ml",
  cl: "{n} cl",
  oz: "{n} oz",
  dash: { one: "{n} dash", other: "{n} dash" },
  drop: { one: "{n} goccia", other: "{n} gocce" },
  barspoon: { one: "{n} bar spoon", other: "{n} bar spoon" },
  tsp: "{n} cucch.no",
  tbsp: "{n} cucch.io",
  piece: "{n}",
  slice: { one: "{n} fettina", other: "{n} fettine" },
  wedge: { one: "{n} spicchio", other: "{n} spicchi" },
  twist: { one: "{n} twist", other: "{n} twist" },
  leaf: { one: "{n} foglia", other: "{n} foglie" },
  sprig: { one: "{n} rametto", other: "{n} rametti" },
  pinch: { one: "{n} pizzico", other: "{n} pizzichi" },
  top_up: "a colmare",
  rinse: "per sciacquare",
  g: "{n} g",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz", "piece", "g"];
