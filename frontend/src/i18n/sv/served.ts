import type en from "../en/served.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Öl och cider",
  wine: "Vin",
  soft: "Läsk och vatten",
  other: "Som den är",
  tapWater: "Ett glas vatten",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
