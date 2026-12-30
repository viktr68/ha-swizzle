import type en from "../en/common.ts";
import type { Translated } from "../types.ts";

export default {
  loading: "Cargando…",
  back: "Atrás",
  save: "Guardar",
  cancel: "Cancelar",
  undo: "Deshacer",
  delete: "Eliminar",
  deleteSure: "¿Eliminar para siempre?",
  keep: "Conservar",
  none: "Ninguno",
  shared: "Común a todos los bares",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
