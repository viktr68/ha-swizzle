import type en from "../en/common.ts";
import type { Translated } from "../types.ts";

export default {
  loading: "Caricamento…",
  back: "Indietro",
  save: "Salva",
  cancel: "Annulla",
  undo: "Annulla",
  delete: "Elimina",
  deleteSure: "Eliminare per sempre?",
  keep: "Conserva",
  none: "Nessuna",
  shared: "Per tutti i bar",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
