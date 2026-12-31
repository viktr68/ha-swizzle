import type en from "../en/collections.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Collecties",
  one: "Collectie",
  any: "Alle collecties",
  hint: "Je eigen groepen drankjes, in je eigen volgorde. Gasten zien ze nooit.",
  none: "Nog geen collecties. Maak er een voor Kerstmis, voor de zomer of met iemands favorieten.",
  add: "Nieuwe collectie",
  name: "Naam van de collectie",
  nameHint: "bijv. Kerstmis",
  search: "Drankje toevoegen",
  empty: "Er zitten nog geen drankjes in.",
  gone: "Deze collectie bestaat niet meer.",
  delete: "Collectie verwijderen",
  deleteHint: "De drankjes blijven bestaan.",
  toMenu: "Maak hier een kaart van",
  added: "{name} zit nu in {collection}",
  removed: "{name} zit niet meer in {collection}",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
