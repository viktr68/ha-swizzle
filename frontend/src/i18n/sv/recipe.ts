import type en from "../en/recipe.ts";
import type { Translated } from "../types.ts";

export default {
  method: "Metod",
  glass: "Glas",
  ice: "Is",
  garnish: "Garnering",
  ingredients: "Ingredienser",
  steps: "Så gör du",
  tools: "Du behöver",
  notes: "Anteckningar",
  serves: "Räcker till",
  strength: "ungefär {percent} %, uppskattat",
  noAlcohol: "utan alkohol",
  optional: "kan uteslutas",
  standIn: "eller: {glass}",
  other: "Något annat",
  measure: "Mät i",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
