import type en from "../en/occasion.ts";
import type { Translated } from "../types.ts";

export default {
  welcome: "Cocktails de bienvenue",
  before_dinner: "Avant le repas",
  after_dinner: "Après le repas",
  brunch: "Brunch",
  summer: "Été",
  christmas: "Noël",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["brunch"];
