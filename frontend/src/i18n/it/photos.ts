import type en from "../en/photos.ts";
import type { Translated } from "../types.ts";

export default {
  add: "Aggiungi foto",
  addToDrink: "Aggiungi una foto del drink",
  drinkHint: "Per le versioni che non hanno una foto propria.",
  addToVersion: "Aggiungi una foto di questa versione",
  ofVersion: "Questa foto è di {name}. Questa versione non ne ha una sua.",
  ofDrink: "Questa foto è del drink. Questa versione non ne ha una sua.",
  studio: "Questa immagine è inclusa in Swizzle. Una tua foto ne prende il posto.",
  studioOf: "Questa immagine è di {name} ed è inclusa in Swizzle. Questa versione non ha una foto sua.",
  of: "Questa foto è di: {name}.",
  shared: "Questa immagine è inclusa in Swizzle.",
  delete: "Elimina la foto",
  adding: "Aggiunta…",
  open: "Apri la foto {n} di {all}",
  photo: "Foto",
  close: "Chiudi",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
