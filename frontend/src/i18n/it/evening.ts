import type en from "../en/evening.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Serate",
  none: "Avvia una serata quando arrivano gli ospiti: quello che preparate finché è in corso resta raccolto insieme, con foto e voti.",
  start: "Avvia una serata",
  startHint: "Quello che preparate in questo bar ne fa parte, finché non la termini.",
  past: "Aggiungine una passata",
  add: "Aggiungi",
  edit: "Modifica la serata",
  gone: "Questa serata non c'è più.",
  since: "In corso, inizio: {time}",
  on: "In corso",
  end: "Termina la serata",
  endSure: "Terminarla ora?",
  ended: "{name}: serata terminata",
  started: "La serata è iniziata",
  name: "Come chiamarla",
  nameHint: "Se lasci vuoto, il nome è la data",
  bar: "Bar",
  menu: "Menu",
  noMenu: "Nessun menu",
  from: "Inizio",
  to: "Fine",
  toHint: "Lascia vuoto finché è in corso.",
  notes: "Note",
  made: "Che cosa è stato preparato",
  madeNone: "Ancora niente. Quello che preparate compare qui da solo.",
  count: { one: "{count} nel diario", other: "{count} nel diario" },
  rated: "Le impressioni di tutti",
  photos: "Foto",
  delete: "Elimina la serata",
  deleteHint: "Quello che è stato preparato resta nel diario.",
  deleted: "Hai eliminato {name}",
  partOf: "Fa parte di:",
  guestPage: "Pagina degli ospiti",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["bar", "menu"];
