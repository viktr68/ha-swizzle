import type en from "../en/photos.ts";
import type { Translated } from "../types.ts";

export default {
  add: "Voeg foto toe",
  addToDrink: "Voeg een foto van het drankje toe",
  addToVersion: "Voeg een foto van deze versie toe",
  ofVersion: "Dit is een foto van {name}. Deze versie heeft er zelf geen.",
  ofDrink: "Dit is een foto van het drankje. Deze versie heeft er zelf geen.",
  delete: "Verwijder de foto",
  adding: "Toevoegen…",
  open: "Open foto {n} van {all}",
  photo: "Foto",
  close: "Sluit",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
