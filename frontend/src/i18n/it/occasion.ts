import type en from "../en/occasion.ts";
import type { Translated } from "../types.ts";

export default {
  welcome: "Drink di benvenuto",
  before_dinner: "Prima di cena",
  after_dinner: "Dopo cena",
  brunch: "Brunch",
  summer: "Estate",
  christmas: "Natale",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["brunch"];
