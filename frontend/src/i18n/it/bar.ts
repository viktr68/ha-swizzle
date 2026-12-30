import type en from "../en/bar.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Quale bar",
  all: "Tutto",
  add: "Aggiungi",
  groupBy: "Raggruppa",
  byKind: "Per tipo",
  byPlace: "Per posizione",
  noPlace: "Senza posizione",
  placeGone: "Questa posizione non c'è più.",
  placeEmpty: "Qui non c'è niente.",
  have: "C'è",
  low: "Poco",
  out: "Finito",
  statusOf: "Quanto ce n'è: {name}",
  spares: { one: "{count} di scorta", other: "{count} di scorta" },
  count: { one: "ne resta {count}", other: "ne restano {count}" },
  opened: "apertura {date}",
  bestBefore: "da consumare entro {date}",
  sparesLeft: { one: "Ce n'è {count} di scorta.", other: "Ce ne sono {count} di scorta." },
  openSpare: "Apri una scorta",
  statusSet: "{name}: {status}",
  emptyTitle: "Questo bar è vuoto",
  emptyText: "Aggiungi quello che hai: bottiglie, bibite, lime. Basta un tocco per ogni cosa.",
  emptyAdd: "Aggiungi le prime cose",
  awayTitle: "Messi via",
  awayNote: "Questo bar è messo via. Quello che contiene non conta finché non torna in uso.",
  bringBack: "Rimettilo in uso",
  broughtBack: "{name} è di nuovo in uso. Controlla che cosa è ancora buono.",
  items: { one: "{count} prodotto", other: "{count} prodotti" },
  left: "restano {amount}",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["statusSet"];
