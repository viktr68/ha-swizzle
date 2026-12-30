import type en from "../en/unitOf.ts";
import type { Translated } from "../types.ts";

export default {
  slice: { one: "{n} fettina di {name}", other: "{n} fettine di {name}" },
  wedge: { one: "{n} spicchio di {name}", other: "{n} spicchi di {name}" },
  twist: { one: "{n} scorza di {name}", other: "{n} scorze di {name}" },
  leaf: { one: "{n} foglia di {name}", other: "{n} foglie di {name}" },
  sprig: { one: "{n} rametto di {name}", other: "{n} rametti di {name}" },
  measure: "{amount} di {name}",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
