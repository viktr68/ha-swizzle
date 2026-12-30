import type en from "../en/like.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Meer zoals deze",
  filter: "Iets als…",
  any: "Zoals elk drankje",
  like: "Zoals {name}",
  base: "Ook met {name} als basis",
  with: "Ook met {names}",
  tastes: "Smaken: {tastes}",
  onHand: "Wat je in huis hebt.",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
