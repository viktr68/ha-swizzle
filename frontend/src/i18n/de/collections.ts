import type en from "../en/collections.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Sammlungen",
  one: "Sammlung",
  any: "Alle Sammlungen",
  hint: "Deine eigenen Gruppen von Drinks, in deiner eigenen Reihenfolge. Gäste sehen sie nie.",
  none: "Noch keine Sammlungen. Leg eine an: für Weihnachten, für den Sommer oder mit den Lieblingsdrinks von jemandem.",
  add: "Neue Sammlung",
  name: "Name der Sammlung",
  nameHint: "z. B. Weihnachten",
  search: "Drink hinzufügen",
  empty: "Noch keine Drinks darin.",
  gone: "Diese Sammlung gibt es nicht mehr.",
  delete: "Sammlung löschen",
  deleteHint: "Die Drinks bleiben erhalten.",
  toMenu: "Getränkekarte daraus machen",
  added: "{name} ist jetzt in {collection}",
  removed: "{name} ist nicht mehr in {collection}",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
