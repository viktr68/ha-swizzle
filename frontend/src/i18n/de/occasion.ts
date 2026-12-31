import type en from "../en/occasion.ts";
import type { Translated } from "../types.ts";

export default {
  welcome: "Willkommensdrinks",
  before_dinner: "Vor dem Essen",
  after_dinner: "Nach dem Essen",
  brunch: "Brunch",
  summer: "Sommer",
  winter: "Winter",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["brunch", "winter"];
