import type en from "../en/nav.ts";
import type { Translated } from "../types.ts";

export default {
  label: "Secciones de Swizzle",
  tonight: "Esta noche",
  drinks: "Cócteles",
  bar: "Bar",
  shopping: "Compras",
  log: "Registro",
  menus: "Menús",
  settings: "Configuración",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = ["bar"];
