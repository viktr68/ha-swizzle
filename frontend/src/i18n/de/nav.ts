import type en from "../en/nav.ts";
import type { Translated } from "../types.ts";

export default {
  label: "Bereiche von Swizzle",
  tonight: "Heute",
  drinks: "Drinks",
  bar: "Bar",
  shopping: "Einkauf",
  log: "Logbuch",
  menus: "Getränkekarten",
  settings: "Einstellungen",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["drinks", "bar"];
