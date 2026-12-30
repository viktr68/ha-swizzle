import type en from "../en/kind.ts";
import type { Translated } from "../types.ts";

export default {
  spirit: "Spirituosen",
  liqueur: "Liköre",
  fortified_wine: "Likörwein",
  wine: "Wein",
  beer_cider: "Bier und Cider",
  bitters: "Bitters",
  syrup: "Sirupe",
  juice: "Säfte",
  mixer: "Filler",
  fresh: "Obst und Kräuter",
  dairy_egg: "Milch und Eier",
  pantry: "Vorratsschrank",
  other: "Sonstiges",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["bitters"];
