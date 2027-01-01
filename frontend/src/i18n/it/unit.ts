import type en from "../en/unit.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "{n} ml",
  cl: "{n} cl",
  oz: "{n} oz",
  dash: { one: "{n} spruzzo", other: "{n} spruzzi" },
  drop: { one: "{n} goccia", other: "{n} gocce" },
  barspoon: { one: "{n} cucchiaino da bar", other: "{n} cucchiaini da bar" },
  tsp: "{n} cucch.no",
  tbsp: "{n} cucch.io",
  piece: "{n}",
  slice: { one: "{n} fettina", other: "{n} fettine" },
  wedge: { one: "{n} spicchio", other: "{n} spicchi" },
  twist: { one: "{n} scorza", other: "{n} scorze" },
  leaf: { one: "{n} foglia", other: "{n} foglie" },
  sprig: { one: "{n} rametto", other: "{n} rametti" },
  pinch: { one: "{n} pizzico", other: "{n} pizzichi" },
  top_up: "a colmare",
  rinse: "per sciacquare",
  g: "{n} g",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz", "piece", "g"];
