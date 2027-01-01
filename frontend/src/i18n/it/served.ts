import type en from "../en/served.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Birra e sidro",
  wine: "Vino",
  soft: "Bibite e acqua",
  other: "Liscio",
  tapWater: "Un bicchiere d'acqua",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
