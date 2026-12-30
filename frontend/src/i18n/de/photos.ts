import type en from "../en/photos.ts";
import type { Translated } from "../types.ts";

export default {
  add: "Foto hinzufügen",
  addToDrink: "Foto des Drinks hinzufügen",
  addToVersion: "Foto dieser Version hinzufügen",
  ofVersion: "Dieses Foto zeigt: {name}. Diese Version hat kein eigenes.",
  ofDrink: "Dieses Foto zeigt den Drink. Diese Version hat kein eigenes.",
  delete: "Foto löschen",
  adding: "Wird hinzugefügt…",
  open: "Foto {n} von {all} öffnen",
  photo: "Foto",
  close: "Schließen",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
