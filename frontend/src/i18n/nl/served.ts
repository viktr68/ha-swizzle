import type en from "../en/served.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Bier en cider",
  wine: "Wijn",
  soft: "Frisdrank en water",
  other: "Overige",
  tapWater: "Een glas water",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
