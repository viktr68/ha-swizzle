import type en from "../en/served.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Cerveza y sidra",
  wine: "Vino",
  soft: "Refrescos y agua",
  other: "Tal cual",
  tapWater: "Un vaso de agua",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
