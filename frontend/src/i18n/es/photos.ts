import type en from "../en/photos.ts";
import type { Translated } from "../types.ts";

export default {
  add: "Agregar una foto",
  addToDrink: "Agregar una foto del cóctel",
  drinkHint: "Para las versiones que no tienen una foto propia.",
  addToVersion: "Agregar una foto de esta versión",
  ofVersion: "La foto es de otra versión: {name}. Esta no tiene una propia.",
  ofDrink: "La foto es del cóctel. Esta versión no tiene una propia.",
  studio: "Esta imagen viene con Swizzle. Una foto tuya ocupa su lugar.",
  studioOf: "La imagen es de otra versión, {name}, y viene con Swizzle. Esta no tiene una foto propia.",
  of: "La foto es de: {name}.",
  shared: "Esta imagen viene con Swizzle.",
  delete: "Eliminar la foto",
  adding: "Agregando…",
  open: "Abrir foto {n} de {all}",
  photo: "Foto",
  close: "Cerrar",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
