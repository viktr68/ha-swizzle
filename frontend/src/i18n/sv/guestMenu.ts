// Tonight's drinks as a guest sees them (SPEC §7b): on the guest page and in its picker.

import type en from "../en/guestMenu.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Öl",
  wine: "Vin",
  soft: "Alkoholfritt",
  other: "Som den är",
  strength: "{percent} %",
  about: "ungefär {percent} %",
  noAlcohol: "Alkoholfri",
  alcohol: "Med eller utan alkohol?",
  with: "Med",
  without: "Utan",
  strong: "Hur stark?",
  light: "Lätt",
  medium: "Mittemellan",
  full: "Stark",
  what: "Vad är du sugen på?",
  kind_sour: "Något syrligt",
  kind_fizzy: "Något med bubblor",
  kind_strong: "Rört och starkt",
  kind_fruity: "Fruktigt och tropiskt",
  kind_creamy: "Något krämigt",
  kind_hot: "Något varmt",
  kind_welcome: "En välkomstdrink",
  kind_beer: "En öl",
  kind_wine: "Ett glas vin",
  kind_soft: "Något alkoholfritt",
  kind_other: "Något rent",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
