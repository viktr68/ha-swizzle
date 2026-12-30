import type en from "../en/glassGroup.ts";
import type { Translated } from "../types.ts";

export default {
  mixed: "Drink e distillati",
  beer: "Birra",
  wine: "Vino",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
