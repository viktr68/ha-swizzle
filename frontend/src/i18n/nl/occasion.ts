import type en from "../en/occasion.ts";
import type { Translated } from "../types.ts";

export default {
  welcome: "Welkomstdrankjes",
  before_dinner: "Vóór het eten",
  after_dinner: "Na het eten",
  brunch: "Brunch",
  summer: "Zomer",
  christmas: "Kerst",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["brunch"];
