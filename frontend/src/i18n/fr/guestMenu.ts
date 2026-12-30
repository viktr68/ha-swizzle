// Tonight's drinks as a guest sees them (SPEC §7b): on the guest page and in its picker.

import type en from "../en/guestMenu.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Bière",
  wine: "Vin",
  soft: "Sans alcool",
  other: "À boire pur",
  strength: "{percent} %",
  about: "environ {percent} %",
  noAlcohol: "Sans alcool",
  alcohol: "Avec ou sans alcool ?",
  with: "Avec",
  without: "Sans",
  strong: "Quelle force ?",
  light: "Légère",
  medium: "Moyenne",
  full: "Forte",
  what: "De quoi avez-vous envie ?",
  kind_sour: "Quelque chose d'acidulé",
  kind_fizzy: "Quelque chose de pétillant",
  kind_strong: "Remué et fort",
  kind_fruity: "Fruité et tropical",
  kind_creamy: "Quelque chose de crémeux",
  kind_hot: "Quelque chose de chaud",
  kind_welcome: "Un cocktail de bienvenue",
  kind_beer: "Une bière",
  kind_wine: "Un verre de vin",
  kind_soft: "Un soft",
  kind_other: "Un alcool pur",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
