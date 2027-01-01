import type en from "../en/unitName.ts";
import type { Translated } from "../types.ts";

export default {
  ml: "ml",
  cl: "cl",
  oz: "oz",
  dash: "golpes",
  drop: "gotas",
  barspoon: "cucharaditas de bar",
  tsp: "cdta.",
  tbsp: "cda.",
  piece: "unidades",
  slice: "rodajas",
  wedge: "gajos",
  twist: "tiras de cáscara",
  leaf: "hojas",
  sprig: "ramitas",
  pinch: "pizcas",
  top_up: "completar",
  rinse: "enjuagar el vaso",
  g: "gramos",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = ["ml", "cl", "oz"];
