import type en from "../en/recipe.ts";
import type { Translated } from "../types.ts";

export default {
  method: "Methode",
  glass: "Glas",
  ice: "IJs",
  garnish: "Garnering",
  ingredients: "Ingrediënten",
  steps: "Zo maak je het",
  tools: "Dit heb je nodig",
  notes: "Notities",
  serves: "Goed voor",
  strength: "ongeveer {percent}%, geschat",
  noAlcohol: "zonder alcohol",
  optional: "optioneel",
  standIn: "of: {glass}",
  other: "Iets anders",
  measure: "Meet in",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
