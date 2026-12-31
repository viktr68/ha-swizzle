import type en from "../en/recipe.ts";
import type { Translated } from "../types.ts";

export default {
  method: "Methode",
  glass: "Glas",
  ice: "Eis",
  garnish: "Garnitur",
  ingredients: "Zutaten",
  steps: "Zubereitung",
  tools: "Du brauchst",
  notes: "Notizen",
  serves: "Reicht für",
  strength: "etwa {percent} %, geschätzt",
  noAlcohol: "ohne Alkohol",
  optional: "optional",
  standIn: "oder: {glass}",
  other: "Etwas anderes",
  measure: "Messen in",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["optional"];
