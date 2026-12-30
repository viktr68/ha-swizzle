import type en from "../en/like.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Dans le même esprit",
  filter: "Dans l'esprit de…",
  any: "Peu importe",
  like: "Comme {name}",
  base: "Même base : {name}",
  with: "Aussi avec {names}",
  tastes: "Goût : {tastes}",
  onHand: "Ce que vous avez à la maison.",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
