import type en from "../en/made.ts";
import type { Translated } from "../types.ts";

export default {
  squeeze: "spremi {from}",
  equal_parts: "si fa con parti uguali di {from}",
  two_to_one: "si fa con due parti di {a} e una di {b}",
  blend: "frulla {from} fino a ottenere una purea",
  separate: "ricava l'albume da {from}",
  spoon: "va bene anche un cucchiaino di {from}",
  other: "si fa con {from}",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
