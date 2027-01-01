import type en from "../en/method.ts";
import type { Translated } from "../types.ts";

export default {
  shake: "Agitado",
  stir: "Refrescado",
  build: "Directo en el vaso",
  blend: "Licuado",
  muddle: "Machacado en el vaso",
  swizzle: "Con swizzle",
  throw: "Escanciado",
  heat: "Calentado en olla",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
