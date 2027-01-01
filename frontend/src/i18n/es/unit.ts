import type en from "../en/unit.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "{n} ml",
  cl: "{n} cl",
  oz: "{n} oz",
  dash: { one: "{n} golpe", other: "{n} golpes" },
  drop: { one: "{n} gota", other: "{n} gotas" },
  barspoon: { one: "{n} cucharadita de bar", other: "{n} cucharaditas de bar" },
  tsp: "{n} cdta.",
  tbsp: "{n} cda.",
  piece: "{n}",
  slice: { one: "{n} rodaja", other: "{n} rodajas" },
  wedge: { one: "{n} gajo", other: "{n} gajos" },
  twist: { one: "{n} tira de cáscara", other: "{n} tiras de cáscara" },
  leaf: { one: "{n} hoja", other: "{n} hojas" },
  sprig: { one: "{n} ramita", other: "{n} ramitas" },
  pinch: { one: "{n} pizca", other: "{n} pizcas" },
  top_up: "completar",
  rinse: "enjuagar",
  g: "{n} g",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz", "piece", "g"];
