import type en from "../en/like.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Más como este",
  filter: "Algo parecido a…",
  any: "Cualquier cóctel",
  like: "Como {name}",
  base: "También a base de {name}",
  with: "También con {names}",
  tastes: "Sabor: {tastes}",
  onHand: "Lo que tienes en casa.",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
