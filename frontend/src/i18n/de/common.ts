import type en from "../en/common.ts";
import type { Translated } from "../types.ts";

export default {
  loading: "Wird geladen…",
  back: "Zurück",
  save: "Speichern",
  cancel: "Abbrechen",
  undo: "Rückgängig",
  delete: "Löschen",
  deleteSure: "Endgültig löschen?",
  keep: "Behalten",
  none: "Keine",
  shared: "Für alle Bars",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
