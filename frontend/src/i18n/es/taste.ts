import type en from "../en/taste.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "ácido",
  sweet: "dulce",
  bitter: "amargo",
  herbal: "herbal",
  fruity: "afrutado",
  spicy: "especiado",
  smoky: "ahumado",
  creamy: "cremoso",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = ["herbal"];
