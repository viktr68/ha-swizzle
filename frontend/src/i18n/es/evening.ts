import type en from "../en/evening.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Veladas",
  none: "Inicia una velada cuando lleguen tus invitados: lo que prepares mientras dure queda reunido, con fotos y calificaciones.",
  start: "Iniciar una velada",
  startHint: "Lo que prepares en este bar se suma a ella, hasta que la termines.",
  past: "Agregar una velada pasada",
  add: "Agregar",
  edit: "Editar la velada",
  gone: "Esta velada ya no existe.",
  since: "En curso desde: {time}",
  on: "En curso",
  end: "Terminar la velada",
  endSure: "¿Terminar ahora?",
  ended: "Velada terminada: {name}",
  started: "La velada empezó",
  name: "Cómo se llama",
  nameHint: "Si lo dejas vacío, será la fecha",
  bar: "Bar",
  menu: "Menú",
  noMenu: "Sin menú",
  from: "Inicio",
  to: "Fin",
  toHint: "Déjalo vacío mientras esté en curso.",
  notes: "Notas",
  made: "Lo que se preparó",
  madeNone: "Nada aún. Lo que prepares aparece aquí solo.",
  count: { one: "{count} en el registro", other: "{count} en el registro" },
  rated: "Qué opinaron todos",
  photos: "Fotos",
  delete: "Eliminar la velada",
  deleteHint: "Lo que se preparó queda en el registro.",
  deleted: "Eliminado: {name}",
  partOf: "En la velada",
  guestPage: "Página de invitados",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = ["bar"];
