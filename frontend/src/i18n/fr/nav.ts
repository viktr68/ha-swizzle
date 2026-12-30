import type en from "../en/nav.ts";
import type { Translated } from "../types.ts";

export default {
  label: "Rubriques de Swizzle",
  tonight: "Ce soir",
  drinks: "Cocktails",
  bar: "Bar",
  shopping: "Courses",
  log: "Journal",
  menus: "Cartes",
  settings: "Paramètres",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["bar"];
