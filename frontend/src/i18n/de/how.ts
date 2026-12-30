import type en from "../en/how.ts";
import type { Translated } from "../types.ts";

export default {
  none: "Kommt mit dem Rest hinein",
  muddle: "Angedrückt",
  float: "Obenauf gegeben",
  rim: "Am Glasrand",
  drop: "Im Shotglas versenkt",
  beside: "Zum Drink serviert",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
