import type en from "../en/shopping.ts";
import type { Translated } from "../types.ts";

export default {
  out: "Agotado",
  outNone: "No hay nada agotado.",
  has: "{bar} tiene {name}",
  sharedHas: "Hay {name} para todos los bares",
  bought: "Comprado",
  boughtOne: "De vuelta: {name}",
  next: "Qué comprar",
  nextHint: "Lo que una sola compra te permitiría preparar, empezando por la que más aporta.",
  nextNone: "Ninguna compra por sí sola te permitiría preparar otro cóctel.",
  opens: { one: "Permite {count} receta más", other: "Permite {count} recetas más" },
  away: "{bar} tiene, pero está fuera de uso",
  all: "Mostrar todo ({count})",
  add: "Agregar a la lista de compras",
  listed: "En la lista de compras: {name}",
  listedMany: "En la lista de compras: {names}",
  listedAlready: "Ya estaba en la lista de compras: {name}",
  ticked: "Marcado en tu lista",
  tickedBack: "Marcado como comprado",
  tickedNew: "Comprado, pero todavía en ningún bar",
  tickedAdd: "Agregar",
  tickedWhich: "¿Dónde va?",
  tickedDismiss: "No preguntar",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
