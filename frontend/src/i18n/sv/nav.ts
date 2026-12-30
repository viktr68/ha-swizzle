import type en from "../en/nav.ts";
import type { Translated } from "../types.ts";

export default {
  label: "Swizzles delar",
  tonight: "Ikväll",
  drinks: "Drinkar",
  bar: "Bar",
  shopping: "Inköp",
  log: "Logg",
  menus: "Menyer",
  settings: "Inställningar",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["bar"];
