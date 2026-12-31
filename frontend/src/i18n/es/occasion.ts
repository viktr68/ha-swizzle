import type en from "../en/occasion.ts";
import type { Translated } from "../types.ts";

export default {
  welcome: "Cócteles de bienvenida",
  before_dinner: "Antes de cenar",
  after_dinner: "Después de cenar",
  brunch: "Brunch",
  summer: "Verano",
  christmas: "Navidad",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = ["brunch"];
