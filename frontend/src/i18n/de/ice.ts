import type en from "../en/ice.ts";
import type { Translated } from "../types.ts";

export default {
  none: "Kein Eis im Glas",
  cubes: "Eiswürfel",
  one_large: "Ein großer Eiswürfel",
  crushed: "Crushed Ice",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
