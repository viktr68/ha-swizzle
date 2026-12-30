import type en from "../en/glassGroup.ts";
import type { Translated } from "../types.ts";

export default {
  mixed: "Drinkar och sprit",
  beer: "Öl",
  wine: "Vin",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
