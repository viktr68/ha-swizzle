import type en from "../en/nav.ts";
import type { Translated } from "../types.ts";

export default {
  label: "Onderdelen van Swizzle",
  tonight: "Vanavond",
  drinks: "Drankjes",
  bar: "Bar",
  shopping: "Inkopen",
  log: "Logboek",
  menus: "Kaarten",
  settings: "Instellingen",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["bar"];
