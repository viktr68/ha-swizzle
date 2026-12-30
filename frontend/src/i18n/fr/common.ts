import type en from "../en/common.ts";
import type { Translated } from "../types.ts";

export default {
  loading: "Chargement…",
  back: "Retour",
  save: "Enregistrer",
  cancel: "Annuler",
  undo: "Annuler",
  delete: "Supprimer",
  deleteSure: "Supprimer pour de bon ?",
  keep: "Garder",
  none: "Aucun",
  shared: "Commun à tous les bars",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
