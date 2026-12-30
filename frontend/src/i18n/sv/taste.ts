import type en from "../en/taste.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "syrligt",
  sweet: "sött",
  bitter: "beskt",
  herbal: "örtigt",
  fruity: "fruktigt",
  spicy: "kryddigt",
  smoky: "rökigt",
  creamy: "krämigt",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
