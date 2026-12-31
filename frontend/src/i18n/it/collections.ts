import type en from "../en/collections.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Raccolte",
  one: "Raccolta",
  any: "Qualsiasi raccolta",
  hint: "I tuoi gruppi di drink, nell'ordine che vuoi. Gli ospiti non li vedono mai.",
  none: "Ancora nessuna raccolta. Creane una per Natale, per l'estate o per i preferiti di qualcuno.",
  add: "Nuova raccolta",
  name: "Nome della raccolta",
  nameHint: "ad es. Natale",
  search: "Aggiungi un drink",
  empty: "Non contiene ancora nessun drink.",
  gone: "Questa raccolta non c'è più.",
  delete: "Elimina la raccolta",
  deleteHint: "I drink non vengono eliminati.",
  toMenu: "Crea un menu da questa",
  added: "{name} ora è in {collection}",
  removed: "{name} non è più in {collection}",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
