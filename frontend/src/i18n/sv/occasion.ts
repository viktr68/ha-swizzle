import type en from "../en/occasion.ts";
import type { Translated } from "../types.ts";

export default {
  welcome: "Välkomstdrinkar",
  before_dinner: "Före middagen",
  after_dinner: "Efter middagen",
  brunch: "Brunch",
  summer: "Sommar",
  christmas: "Jul",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["brunch"];
