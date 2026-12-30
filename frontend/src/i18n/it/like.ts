import type en from "../en/like.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Altri simili a questo",
  filter: "Qualcosa di simile a…",
  any: "Qualsiasi drink",
  like: "Simile a {name}",
  base: "Anche a base di {name}",
  with: "Anche con {names}",
  tastes: "Sapore: {tastes}",
  onHand: "Quello che hai in casa.",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
