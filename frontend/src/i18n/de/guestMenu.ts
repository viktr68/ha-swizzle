// Tonight's drinks as a guest sees them (SPEC §7b): on the guest page and in its picker.

import type en from "../en/guestMenu.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Bier",
  wine: "Wein",
  soft: "Alkoholfrei",
  other: "Pur",
  strength: "{percent} %",
  about: "etwa {percent} %",
  noAlcohol: "Alkoholfrei",
  alcohol: "Mit oder ohne Alkohol?",
  with: "Mit",
  without: "Ohne",
  strong: "Wie stark?",
  light: "Leicht",
  medium: "Mittel",
  full: "Stark",
  what: "Worauf hast du Lust?",
  kind_sour: "Etwas Saures",
  kind_fizzy: "Etwas Spritziges",
  kind_strong: "Gerührt und stark",
  kind_fruity: "Fruchtig und tropisch",
  kind_creamy: "Etwas Cremiges",
  kind_hot: "Etwas Heißes",
  kind_welcome: "Ein Willkommensdrink",
  kind_beer: "Ein Bier",
  kind_wine: "Ein Glas Wein",
  kind_soft: "Ein Softdrink",
  kind_other: "Etwas Pures",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
