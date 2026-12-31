import type en from "../en/print.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Print de drankkaart",
  style: "Stijl",
  classic: "Klassiek",
  plain: "Eenvoudig",
  heading: "Kop",
  ingredients: "Ingrediënten",
  glass: "Glas",
  strength: "Sterkte",
  drawing: "Tekening van het glas",
  print: "Print",
  share: "Deel als afbeelding",
  save: "Bewaar als afbeelding",
  making: "Afbeelding maken…",
  failed: "Kon de afbeelding niet maken.",
  madeHere: "Op dit apparaat gemaakt. Er wordt niets geüpload.",
  hold: "Wordt de afbeelding niet bewaard, houd die dan ingedrukt.",
  inApp: "De Home Assistant-app kan niet printen. Bewaar als afbeelding, of open Swizzle in een browser.",
  card: "Receptkaart",
  cardHint: "Het recept als afbeelding, om naar een vriend te sturen.",
  look: "Kleuren",
  light: "Licht",
  dark: "Donker",
  picture: "Beeld",
  photo: "Foto",
  studio: "Studiobeeld",
  drawn: "Tekening van het glas",
  also: "Toon ook",
  tickVersion: "Hoe de versie heet",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["print"];
