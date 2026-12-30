import type en from "../en/glassGroup.ts";
import type { Translated } from "../types.ts";

export default {
  mixed: "Cocktails en sterkedrank",
  beer: "Bier",
  wine: "Wijn",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
