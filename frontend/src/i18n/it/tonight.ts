import type en from "../en/tonight.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Quale bar",
  barGone: "Il bar di quell'etichetta non c'è più.",
  barAway: "{name} è stato messo via.",
  all: "Tutti i bar",
  ready: "Si possono fare ora",
  readyNone: "Al momento qui non si può fare nulla.",
  fetch: "Si possono fare se prendi qualcosa",
  short: "Manca una cosa",
  filter: "Filtra",
  surprise: "Sorprendimi",
  how: "Che ne dici di questo?",
  another: "Un altro",
  emptyTitle: "Il tuo bar è vuoto",
  emptyText: "Aggiungi quello che hai in casa: qui compariranno i drink che puoi preparare.",
  emptyAdd: "Riempi il bar",
  noMatch: "Nulla di ciò che si può fare corrisponde al filtro.",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
