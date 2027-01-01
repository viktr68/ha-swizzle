import type en from "../en/unitOf.ts";
import type { Translated } from "../types.ts";

export default {
  slice: { one: "{n} skiva {name}", other: "{n} skivor {name}" },
  wedge: { one: "{n} klyfta {name}", other: "{n} klyftor {name}" },
  twist: { one: "{n} remsa {name}skal", other: "{n} remsor {name}skal" },
  leaf: { one: "{n} blad {name}", other: "{n} blad {name}" },
  sprig: { one: "{n} kvist {name}", other: "{n} kvistar {name}" },
  measure: "{amount} {name}",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["measure"];
