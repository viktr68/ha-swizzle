import type en from "../en/how.ts";
import type { Translated } from "../types.ts";

export default {
  none: "Va avec le reste",
  muddle: "À piler",
  float: "À faire flotter",
  rim: "Sur le bord du verre",
  drop: "À plonger, dans un verre à shot",
  beside: "Servi à côté",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
