import type en from "../en/diff.ts";
import type { Translated } from "../types.ts";

export default {
  about: "{what}: {change}",
  nowOptional: "nu optioneel",
  notOptional: "niet meer optioneel",
  noNote: "opmerking verwijderd",
  anyBottle: "elke fles",
  from: "Gewijzigd ten opzichte van {name}",
  none: "Geen verschil in het recept.",
  compare: "Vergelijk met",
  nothing: "Niets",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["about"];
