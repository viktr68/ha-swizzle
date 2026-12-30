import type en from "../en/how.ts";
import type { Translated } from "../types.ts";

export default {
  none: "Si aggiunge con il resto",
  muddle: "Da pestare",
  float: "In superficie",
  rim: "Sul bordo del bicchiere",
  drop: "Da far cadere nel drink, in un bicchierino",
  beside: "A parte, accanto al drink",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
