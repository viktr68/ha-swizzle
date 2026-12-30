import type en from "../en/common.ts";
import type { Translated } from "../types.ts";

export default {
  loading: "Läser in…",
  back: "Tillbaka",
  save: "Spara",
  cancel: "Avbryt",
  undo: "Ångra",
  delete: "Ta bort",
  deleteSure: "Ta bort för gott?",
  keep: "Behåll",
  none: "Ingen",
  shared: "Delas av alla barer",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
