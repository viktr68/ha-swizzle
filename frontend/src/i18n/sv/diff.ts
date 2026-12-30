import type en from "../en/diff.ts";
import type { Translated } from "../types.ts";

export default {
  about: "{what}: {change}",
  nowOptional: "kan nu uteslutas",
  notOptional: "kan inte längre uteslutas",
  noNote: "kommentaren borttagen",
  anyBottle: "vilken flaska som helst",
  from: "Ändrat från {name}",
  none: "Ingen skillnad i receptet.",
  compare: "Jämför med",
  nothing: "Inget",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["about"];
