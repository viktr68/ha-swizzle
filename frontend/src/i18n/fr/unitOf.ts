import type en from "../en/unitOf.ts";
import type { Translated } from "../types.ts";

export default {
  slice: { one: "{n} rondelle de {name}", other: "{n} rondelles de {name}" },
  wedge: { one: "{n} quartier de {name}", other: "{n} quartiers de {name}" },
  twist: { one: "{n} zeste de {name}", other: "{n} zestes de {name}" },
  leaf: { one: "{n} feuille de {name}", other: "{n} feuilles de {name}" },
  sprig: { one: "{n} brin de {name}", other: "{n} brins de {name}" },
  measure: "{amount} de {name}",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
