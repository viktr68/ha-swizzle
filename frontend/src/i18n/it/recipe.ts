import type en from "../en/recipe.ts";
import type { Translated } from "../types.ts";

export default {
  method: "Metodo",
  glass: "Bicchiere",
  ice: "Ghiaccio",
  garnish: "Guarnizione",
  ingredients: "Ingredienti",
  steps: "Preparazione",
  tools: "Occorrente",
  notes: "Note",
  serves: "Porzioni",
  strength: "circa {percent}%, stimato",
  noAlcohol: "senza alcol",
  optional: "opzionale",
  standIn: "oppure: {glass}",
  other: "Qualcos'altro",
  measure: "Misura in",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
