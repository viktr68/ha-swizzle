import type en from "../en/ice.ts";
import type { Translated } from "../types.ts";

export default {
  none: "Sin hielo en el vaso",
  cubes: "Cubos de hielo",
  one_large: "Un cubo grande de hielo",
  crushed: "Hielo picado",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
