import type en from "../en/recipe.ts";
import type { Translated } from "../types.ts";

export default {
  method: "Método",
  glass: "Copa o vaso",
  ice: "Hielo",
  garnish: "Decoración",
  ingredients: "Ingredientes",
  steps: "Preparación",
  tools: "Necesitas",
  notes: "Notas",
  serves: "Rinde",
  strength: "aprox. {percent} %, estimado",
  noAlcohol: "sin alcohol",
  optional: "opcional",
  standIn: "o: {glass}",
  other: "Otra cosa",
  measure: "Medir en",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
