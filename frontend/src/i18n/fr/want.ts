import type en from "../en/want.ts";
import type { Translated } from "../types.ts";

export default {
  title: "À essayer",
  hint: "Des cocktails à essayer, et aussi des bières et des vins. Un cocktail de cette liste est signalé dans « Ce soir » quand il est faisable.",
  none: "Rien dans la liste pour l'instant.",
  listed: "Dans la liste « À essayer »",
  what: "Un cocktail, une bière, un vin…",
  note: "Remarque",
  add: "Ajouter",
  done: "Essayé",
  doneOn: "Essayé le {date}",
  again: "À réessayer",
  remove: "Retirer {name} de la liste",
  removed: "{name} n'est plus dans la liste",
  ticked: "Essayé : {name}",
  added: "{name} est dans la liste",
  by: "Ajouté par {name}",
  doneList: { one: "{count} essayé", other: "{count} essayés" },
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
