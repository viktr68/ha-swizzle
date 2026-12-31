import type en from "../en/print.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Skriv ut menyn",
  style: "Stil",
  classic: "Klassisk",
  plain: "Enkel",
  heading: "Rubrik",
  ingredients: "Ingredienser",
  glass: "Glas",
  strength: "Styrka",
  drawing: "Teckning av glaset",
  print: "Skriv ut",
  share: "Dela som bild",
  save: "Spara som bild",
  making: "Gör bilden…",
  failed: "Bilden kunde inte göras.",
  madeHere: "Den görs på den här enheten. Inget laddas upp.",
  hold: "Håll fingret på bilden om den inte sparas.",
  inApp: "Home Assistant-appen kan inte skriva ut. Spara som bild, eller öppna Swizzle i en webbläsare.",
  card: "Receptkort",
  cardHint: "Receptet som en bild, att skicka till en vän.",
  look: "Färger",
  light: "Ljust",
  dark: "Mörkt",
  picture: "Bild",
  photo: "Foto",
  studio: "Studiobild",
  drawn: "Teckning av glaset",
  also: "Visa också",
  tickVersion: "Vad versionen heter",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
