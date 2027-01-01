import type en from "../en/served.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Bière et cidre",
  wine: "Vin",
  soft: "Softs et eau",
  other: "À boire pur",
  tapWater: "Un verre d'eau",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
