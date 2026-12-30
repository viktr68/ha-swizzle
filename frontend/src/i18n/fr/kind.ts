import type en from "../en/kind.ts";
import type { Translated } from "../types.ts";

export default {
  spirit: "Spiritueux",
  liqueur: "Liqueurs",
  fortified_wine: "Vins mutés",
  wine: "Vin",
  beer_cider: "Bière et cidre",
  bitters: "Bitters",
  syrup: "Sirops",
  juice: "Jus",
  mixer: "Softs",
  fresh: "Fruits et herbes",
  dairy_egg: "Laitages et œufs",
  pantry: "Épicerie",
  other: "Autre",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["liqueur", "bitters"];
