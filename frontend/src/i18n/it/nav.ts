import type en from "../en/nav.ts";
import type { Translated } from "../types.ts";

export default {
  label: "Sezioni di Swizzle",
  tonight: "Stasera",
  drinks: "Drink",
  bar: "Bar",
  shopping: "Spesa",
  log: "Diario",
  menus: "Menu",
  settings: "Impostazioni",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["bar"];
