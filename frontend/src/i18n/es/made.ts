import type en from "../en/made.ts";
import type { Translated } from "../types.ts";

export default {
  squeeze: "exprime {from}",
  equal_parts: "prepáralo: partes iguales de {from}",
  two_to_one: "prepáralo: dos partes de {a} y una de {b}",
  blend: "licúa {from} hasta que no queden trozos",
  separate: "separa la clara de {from}",
  spoon: "una cucharadita de {from} sirve igual",
  other: "prepáralo con {from}",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
