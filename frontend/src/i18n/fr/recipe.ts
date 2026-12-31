import type en from "../en/recipe.ts";
import type { Translated } from "../types.ts";

export default {
  method: "Méthode",
  glass: "Verre",
  ice: "Glace",
  garnish: "Décoration",
  ingredients: "Ingrédients",
  steps: "Préparation",
  tools: "Il vous faut",
  notes: "Remarques",
  serves: "Portions",
  strength: "environ {percent} %, estimation",
  noAlcohol: "sans alcool",
  optional: "facultatif",
  standIn: "ou : {glass}",
  other: "Autre chose",
  measure: "Mesurer en",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
