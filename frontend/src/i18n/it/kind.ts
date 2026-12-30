import type en from "../en/kind.ts";
import type { Translated } from "../types.ts";

export default {
  spirit: "Distillati",
  liqueur: "Liquori",
  fortified_wine: "Vini liquorosi",
  wine: "Vino",
  beer_cider: "Birra e sidro",
  bitters: "Bitter in gocce",
  syrup: "Sciroppi",
  juice: "Succhi",
  mixer: "Bibite e mixer",
  fresh: "Frutta ed erbe",
  dairy_egg: "Latticini e uova",
  pantry: "Dispensa",
  other: "Altro",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
