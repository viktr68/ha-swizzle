import type en from "../en/kind.ts";
import type { Translated } from "../types.ts";

export default {
  spirit: "Sprit",
  liqueur: "Likörer",
  fortified_wine: "Starkvin",
  wine: "Vin",
  beer_cider: "Öl och cider",
  bitters: "Bitters",
  syrup: "Siraper",
  juice: "Juicer",
  mixer: "Läsk och blanddrycker",
  fresh: "Frukt och örter",
  dairy_egg: "Mejeri och ägg",
  pantry: "Skafferi",
  other: "Övrigt",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["bitters"];
