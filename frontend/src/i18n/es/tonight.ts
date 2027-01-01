import type en from "../en/tonight.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Qué bar",
  barGone: "El bar de esa etiqueta ya no existe.",
  barAway: "{name} está fuera de uso.",
  all: "Todos los bares",
  ready: "Listo ahora",
  readyNone: "Aquí no se puede preparar nada en este momento.",
  fetch: "Listo si traes algo",
  short: "Falta un ingrediente",
  filter: "Filtrar",
  surprise: "Sorpréndeme",
  how: "¿Qué tal este?",
  another: "Otro",
  emptyTitle: "Tu bar está vacío",
  emptyText: "Agrega lo que tienes en casa y aquí aparecerán los cócteles que puedes preparar.",
  emptyAdd: "Llenar el bar",
  noMatch: "Nada de lo que se puede preparar coincide con el filtro.",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
