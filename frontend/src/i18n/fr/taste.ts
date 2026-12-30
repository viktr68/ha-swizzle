import type en from "../en/taste.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "acidulé",
  sweet: "sucré",
  bitter: "amer",
  herbal: "herbacé",
  fruity: "fruité",
  spicy: "épicé",
  smoky: "fumé",
  creamy: "crémeux",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
