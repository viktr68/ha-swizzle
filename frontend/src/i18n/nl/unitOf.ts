import type en from "../en/unitOf.ts";
import type { Translated } from "../types.ts";

export default {
  slice: { one: "{n} schijfje {name}", other: "{n} schijfjes {name}" },
  wedge: { one: "{n} partje {name}", other: "{n} partjes {name}" },
  twist: { one: "{n} reepje {name}schil", other: "{n} reepjes {name}schil" },
  leaf: { one: "{n} blaadje {name}", other: "{n} blaadjes {name}" },
  sprig: { one: "{n} takje {name}", other: "{n} takjes {name}" },
  measure: "{amount} {name}",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["measure"];
