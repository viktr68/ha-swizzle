import type en from "../en/ingredients.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Ingredientes",
  about: "Sobre este ingrediente",
  which: "Qué ingredientes",
  all: "Todos",
  home: "En casa",
  own: "Propios",
  addOwn: "Agregar uno propio",
  yours: "Ingrediente propio",
  ownNone: "Ninguno aún. Agrega lo que Swizzle no tiene, o algo que preparas en casa.",
  homeNone: "No hay en casa.",
  staple: "Se supone que hay en casa.",
  gone: "Este ingrediente ya no existe.",
  onBottles: "En botellas: {names}",
  notAs: "Solo sirve cuando una receta pide justo esto, no como {name}.",
  counts: "Qué sirve como tal",
  countsHint: "Una receta que pide {name} se puede preparar con cualquiera de estos.",
  kinds: "Tipos",
  made: "Se puede preparar",
  swaps: "Sustitutos que permites",
  flavoured: "Con sabor",
  flavouredHint: "Solo sirven cuando una receta los pide.",
  addTo: "Agregar a un bar",
  drinks: "Cócteles que lo llevan",
  drinksNone: "Ningún cóctel lo lleva.",
  asksFor: "La receta pide {name}",
  deleteHint: "Un ingrediente que se usa en un bar o en una receta no se puede eliminar.",
  homemade: "Para hacer en casa",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
