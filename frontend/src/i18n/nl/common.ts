import type en from "../en/common.ts";
import type { Translated } from "../types.ts";

export default {
  loading: "Laden…",
  back: "Terug",
  save: "Bewaar",
  cancel: "Annuleer",
  undo: "Maak ongedaan",
  delete: "Verwijder",
  deleteSure: "Voorgoed verwijderen?",
  keep: "Behoud",
  none: "Geen",
  shared: "Gedeeld door alle bars",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
