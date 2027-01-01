import type en from "../en/unit.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "{n} ml",
  cl: "{n} cl",
  oz: "{n} oz",
  dash: { one: "{n} stänk", other: "{n} stänk" },
  drop: { one: "{n} droppe", other: "{n} droppar" },
  barspoon: { one: "{n} barsked", other: "{n} barskedar" },
  tsp: "{n} tsk",
  tbsp: "{n} msk",
  piece: "{n}",
  slice: { one: "{n} skiva", other: "{n} skivor" },
  wedge: { one: "{n} klyfta", other: "{n} klyftor" },
  twist: { one: "{n} remsa skal", other: "{n} remsor skal" },
  leaf: { one: "{n} blad", other: "{n} blad" },
  sprig: { one: "{n} kvist", other: "{n} kvistar" },
  pinch: { one: "{n} nypa", other: "{n} nypor" },
  top_up: "fyll upp",
  rinse: "skölj glaset",
  g: "{n} g",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz", "piece", "g"];
