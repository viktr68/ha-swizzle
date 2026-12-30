import type en from "../en/how.ts";
import type { Translated } from "../types.ts";

export default {
  none: "Va con lo demás",
  muddle: "Para machacar",
  float: "Flotando encima",
  rim: "En el borde de la copa o vaso",
  drop: "En un vaso de shot que se deja caer dentro",
  beside: "Aparte, junto al cóctel",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
