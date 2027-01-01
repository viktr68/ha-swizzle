import type en from "../en/method.ts";
import type { Translated } from "../types.ts";

export default {
  shake: "Shakerato",
  stir: "Mescolato",
  build: "Preparato nel bicchiere",
  blend: "Frullato",
  muddle: "Pestato nel bicchiere",
  swizzle: "Con lo swizzle stick",
  throw: "Versato tra due shaker",
  heat: "Scaldato in un pentolino",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
