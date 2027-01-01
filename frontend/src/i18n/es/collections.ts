import type en from "../en/collections.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Colecciones",
  one: "Colección",
  any: "Cualquier colección",
  hint: "Tus propios grupos de cócteles, en el orden que quieras. Los invitados nunca los ven.",
  none: "Todavía no hay colecciones. Crea una para Navidad, para el verano o con los favoritos de alguien.",
  add: "Nueva colección",
  name: "Nombre de la colección",
  nameHint: "p. ej., Navidad",
  search: "Agregar un cóctel",
  empty: "Todavía no tiene cócteles.",
  gone: "Esta colección ya no existe.",
  delete: "Eliminar la colección",
  deleteHint: "Los cócteles no se eliminan.",
  toMenu: "Crear un menú con esto",
  added: "{name} ya está en {collection}",
  removed: "{name} ya no está en {collection}",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
