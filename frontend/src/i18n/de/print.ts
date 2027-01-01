import type en from "../en/print.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Getränkekarte drucken",
  style: "Stil",
  classic: "Klassisch",
  plain: "Schlicht",
  heading: "Überschrift",
  ingredients: "Zutaten",
  glass: "Glas",
  strength: "Stärke",
  drawing: "Zeichnung des Glases",
  print: "Drucken",
  share: "Als Bild teilen",
  save: "Als Bild speichern",
  making: "Bild wird erstellt…",
  failed: "Das Bild konnte nicht erstellt werden.",
  madeHere: "Auf diesem Gerät erstellt. Nichts wird hochgeladen.",
  hold: "Wird es nicht gespeichert, halte das Bild gedrückt.",
  inApp: "Die Home-Assistant-App kann nicht drucken. Speichere stattdessen ein Bild oder öffne Swizzle im Browser.",
  card: "Rezeptkarte",
  cardHint: "Das Rezept als Bild, zum Verschicken an Freunde.",
  look: "Farben",
  light: "Hell",
  dark: "Dunkel",
  picture: "Bild",
  photo: "Foto",
  studio: "Studiobild",
  drawn: "Zeichnung des Glases",
  also: "Auch zeigen",
  tickVersion: "Wie die Version heißt",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
