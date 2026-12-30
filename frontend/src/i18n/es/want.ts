import type en from "../en/want.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Quiero probar",
  hint: "Cócteles por probar, y también cervezas y vinos. Un cóctel de aquí se marca en Esta noche cuando se puede preparar.",
  none: "Aún no hay nada en la lista.",
  listed: "En la lista Quiero probar",
  what: "Un cóctel, una cerveza, un vino…",
  note: "Nota",
  add: "Agregar",
  done: "Hecho",
  doneOn: "Hecho el {date}",
  again: "Volver a la lista",
  remove: "Quitar {name} de la lista",
  removed: "Fuera de la lista: {name}",
  ticked: "Hecho: {name}",
  added: "En la lista: {name}",
  by: "Lo agregó {name}",
  doneList: { one: "{count} hecho", other: "{count} hechos" },
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
