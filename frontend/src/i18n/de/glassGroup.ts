import type en from "../en/glassGroup.ts";
import type { Translated } from "../types.ts";

export default {
  mixed: "Drinks und Spirituosen",
  beer: "Bier",
  wine: "Wein",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
