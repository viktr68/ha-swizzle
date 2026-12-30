import type en from "../en/diff.ts";
import type { Translated } from "../types.ts";

export default {
  about: "{what}: {change}",
  nowOptional: "ora opzionale",
  notOptional: "non più opzionale",
  noNote: "commento rimosso",
  anyBottle: "qualsiasi bottiglia",
  from: "Rispetto a {name}",
  none: "Nessuna differenza nella ricetta.",
  compare: "Confronta con",
  nothing: "Niente",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["about"];
