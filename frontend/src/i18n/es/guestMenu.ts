// Tonight's drinks as a guest sees them (SPEC §7b): on the guest page and in its picker.

import type en from "../en/guestMenu.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Cerveza",
  wine: "Vino",
  soft: "Sin alcohol",
  other: "Tal cual",
  strength: "{percent} %",
  about: "aprox. {percent} %",
  noAlcohol: "Sin alcohol",
  alcohol: "¿Con o sin alcohol?",
  with: "Con",
  without: "Sin",
  strong: "¿Ligero o fuerte?",
  light: "Ligero",
  medium: "Intermedio",
  full: "Fuerte",
  what: "¿De qué tienes ganas?",
  kind_sour: "Algo ácido",
  kind_fizzy: "Algo con burbujas",
  kind_strong: "Revuelto y fuerte",
  kind_fruity: "Afrutado y tropical",
  kind_creamy: "Algo cremoso",
  kind_hot: "Algo caliente",
  kind_welcome: "Un cóctel de bienvenida",
  kind_beer: "Una cerveza",
  kind_wine: "Una copa de vino",
  kind_soft: "Algo sin alcohol",
  kind_other: "Algo sin mezclar",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
