import type en from "../en/taste.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "aspro",
  sweet: "dolce",
  bitter: "amaro",
  herbal: "erbaceo",
  fruity: "fruttato",
  spicy: "speziato",
  smoky: "affumicato",
  creamy: "cremoso",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
