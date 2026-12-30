// Tonight's drinks as a guest sees them (SPEC §7b): on the guest page and in its picker.

import type en from "../en/guestMenu.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Birra",
  wine: "Vino",
  soft: "Analcolico",
  other: "Liscio",
  strength: "{percent}%",
  about: "circa {percent}%",
  noAlcohol: "Analcolico",
  alcohol: "Con o senza alcol?",
  with: "Con",
  without: "Senza",
  strong: "Quanto forte?",
  light: "Leggero",
  medium: "Via di mezzo",
  full: "Forte",
  what: "Di che cosa hai voglia?",
  kind_sour: "Qualcosa di aspro",
  kind_fizzy: "Qualcosa di frizzante",
  kind_strong: "Mescolato e forte",
  kind_fruity: "Fruttato e tropicale",
  kind_creamy: "Qualcosa di cremoso",
  kind_hot: "Qualcosa di caldo",
  kind_welcome: "Un drink di benvenuto",
  kind_beer: "Una birra",
  kind_wine: "Un bicchiere di vino",
  kind_soft: "Una bibita",
  kind_other: "Qualcosa di liscio",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["strength"];
