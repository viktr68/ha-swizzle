import type en from "../en/photos.ts";
import type { Translated } from "../types.ts";

export default {
  add: "Aggiungi foto",
  addToDrink: "Aggiungi una foto del drink",
  addToVersion: "Aggiungi una foto di questa versione",
  ofVersion: "Questa foto è di {name}. Questa versione non ne ha una sua.",
  ofDrink: "Questa foto è del drink. Questa versione non ne ha una sua.",
  delete: "Elimina la foto",
  adding: "Aggiunta…",
  open: "Apri la foto {n} di {all}",
  photo: "Foto",
  close: "Chiudi",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
