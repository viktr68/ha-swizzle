import type en from "../en/like.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Mehr in dieser Art",
  filter: "Etwas wie…",
  any: "Beliebiger Drink",
  like: "Wie {name}",
  base: "Gleiche Basis: {name}",
  with: "Auch drin: {names}",
  tastes: "Geschmack: {tastes}",
  onHand: "Was du zu Hause hast.",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
