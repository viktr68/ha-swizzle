import type en from "../en/served.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Bier und Cider",
  wine: "Wein",
  soft: "Softdrinks und Wasser",
  other: "Pur",
  tapWater: "Ein Glas Wasser",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
