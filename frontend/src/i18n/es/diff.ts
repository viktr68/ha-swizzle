import type en from "../en/diff.ts";
import type { Translated } from "../types.ts";

export default {
  about: "{what}: {change}",
  nowOptional: "ahora opcional",
  notOptional: "ya no es opcional",
  noNote: "sin el comentario",
  anyBottle: "cualquier botella",
  from: "Cambios respecto a: {name}",
  none: "No hay diferencias en la receta.",
  compare: "Comparar con",
  nothing: "Nada",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = ["about"];
