import type en from "../en/unitOf.ts";
import type { Translated } from "../types.ts";

export default {
  slice: { one: "{n} Scheibe {name}", other: "{n} Scheiben {name}" },
  wedge: { one: "{n} Spalte {name}", other: "{n} Spalten {name}" },
  twist: { one: "{n} Zeste {name}", other: "{n} Zesten {name}" },
  leaf: { one: "{n} Blatt {name}", other: "{n} Blätter {name}" },
  sprig: { one: "{n} Zweig {name}", other: "{n} Zweige {name}" },
  measure: "{amount} {name}",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["measure"];
