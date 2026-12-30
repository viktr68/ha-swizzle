import type en from "../en/add.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Agregar al bar",
  to: "Agregar a",
  search: "Busca, p. ej., ginebra o limas",
  addOne: "Agregar {name}",
  there: "En el bar",
  thereOut: "Agotado",
  added: "Agregado: {name}",
  details: "Detalles",
  staple: "se supone que hay en casa",
  noMatch: "No hay nada con ese nombre.",
  own: "Agregar «{name}» como ingrediente propio",
  ownName: "Nombre",
  ownUnder: "¿Qué es?",
  ownPick: "Elige…",
  ownOther: "{kind}: otra cosa",
  flavoured: "Con sabor",
  flavouredHint: "Como un vodka con pimienta. No sirve entonces para una receta que pide {name}, solo para una que pide justo esto.",
  ownHint: "Elige lo que más se le parezca. Así, una receta que pide ginebra también se puede preparar con tu propia ginebra.",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
