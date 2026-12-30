import type en from "../en/kind.ts";
import type { Translated } from "../types.ts";

export default {
  spirit: "Destilados",
  liqueur: "Licores",
  fortified_wine: "Vino fortificado",
  wine: "Vino",
  beer_cider: "Cerveza y sidra",
  bitters: "Amargos",
  syrup: "Jarabes",
  juice: "Jugos",
  mixer: "Refrescos y mezclas",
  fresh: "Frutas y hierbas",
  dairy_egg: "Lácteos y huevos",
  pantry: "Despensa",
  other: "Otros",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
