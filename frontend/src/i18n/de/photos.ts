import type en from "../en/photos.ts";
import type { Translated } from "../types.ts";

export default {
  add: "Foto hinzufügen",
  addToDrink: "Foto des Drinks hinzufügen",
  drinkHint: "Für die Versionen, die kein eigenes Foto haben.",
  addToVersion: "Foto dieser Version hinzufügen",
  ofVersion: "Dieses Foto zeigt: {name}. Diese Version hat kein eigenes.",
  ofDrink: "Dieses Foto zeigt den Drink. Diese Version hat kein eigenes.",
  studio: "Dieses Bild ist bei Swizzle dabei. Ein eigenes Foto tritt an seine Stelle.",
  studioOf: "Dieses Bild zeigt: {name}. Es ist bei Swizzle dabei. Diese Version hat kein eigenes Foto.",
  of: "Dieses Foto zeigt: {name}.",
  shared: "Dieses Bild ist bei Swizzle dabei.",
  delete: "Foto löschen",
  adding: "Wird hinzugefügt…",
  open: "Foto {n} von {all} öffnen",
  photo: "Foto",
  close: "Schließen",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
