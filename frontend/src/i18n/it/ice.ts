import type en from "../en/ice.ts";
import type { Translated } from "../types.ts";

export default {
  none: "Senza ghiaccio nel bicchiere",
  cubes: "Ghiaccio a cubetti",
  one_large: "Un cubo di ghiaccio grande",
  crushed: "Ghiaccio tritato",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
