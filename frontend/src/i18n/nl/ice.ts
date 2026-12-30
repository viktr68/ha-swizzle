import type en from "../en/ice.ts";
import type { Translated } from "../types.ts";

export default {
  none: "Geen ijs in het glas",
  cubes: "IJsblokjes",
  one_large: "Eén groot ijsblok",
  crushed: "Crushed ice",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["crushed"];
