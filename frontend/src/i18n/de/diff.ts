import type en from "../en/diff.ts";
import type { Translated } from "../types.ts";

export default {
  about: "{what}: {change}",
  nowOptional: "jetzt optional",
  notOptional: "nicht mehr optional",
  noNote: "Notiz entfernt",
  anyBottle: "beliebige Flasche",
  from: "Geändert gegenüber: {name}",
  none: "Kein Unterschied im Rezept.",
  compare: "Vergleichen mit",
  nothing: "Nichts",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["about"];
