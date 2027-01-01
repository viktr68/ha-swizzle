import type en from "../en/like.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Mer som den här",
  filter: "Något i stil med…",
  any: "Som vilken drink som helst",
  like: "Som {name}",
  base: "Också baserad på {name}",
  with: "Också med {names}",
  tastes: "Smakar: {tastes}",
  onHand: "Det du har hemma.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
