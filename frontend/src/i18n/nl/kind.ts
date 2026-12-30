import type en from "../en/kind.ts";
import type { Translated } from "../types.ts";

export default {
  spirit: "Sterkedrank",
  liqueur: "Likeuren",
  fortified_wine: "Versterkte wijn",
  wine: "Wijn",
  beer_cider: "Bier en cider",
  bitters: "Bitters",
  syrup: "Siropen",
  juice: "Sappen",
  mixer: "Mixers",
  fresh: "Fruit en kruiden",
  dairy_egg: "Zuivel en eieren",
  pantry: "Voorraadkast",
  other: "Overige",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["bitters", "mixer"];
