import type en from "../en/diff.ts";
import type { Translated } from "../types.ts";

export default {
  about: "{what} : {change}",
  nowOptional: "désormais facultatif",
  notOptional: "n'est plus facultatif",
  noNote: "commentaire retiré",
  anyBottle: "n'importe quelle bouteille",
  from: "Ce qui change par rapport à {name}",
  none: "Aucune différence dans la recette.",
  compare: "Comparer avec",
  nothing: "Rien",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
