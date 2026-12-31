import type en from "../en/collections.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Samlingar",
  one: "Samling",
  any: "Alla samlingar",
  hint: "Dina egna grupper av drinkar, i din egen ordning. Gäster ser dem aldrig.",
  none: "Inga samlingar än. Gör en för julen, för sommaren eller för någons favoriter.",
  add: "Ny samling",
  name: "Samlingens namn",
  nameHint: "t.ex. Jul",
  search: "Lägg till en drink",
  empty: "Inga drinkar i den än.",
  gone: "Samlingen finns inte längre.",
  delete: "Ta bort samlingen",
  deleteHint: "Drinkarna finns kvar.",
  toMenu: "Gör en meny av den här",
  added: "{name} finns nu i {collection}",
  removed: "{name} finns inte längre i {collection}",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
