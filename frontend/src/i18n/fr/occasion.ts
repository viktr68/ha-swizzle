import type en from "../en/occasion.ts";
import type { Translated } from "../types.ts";

export default {
  welcome: "Cocktails de bienvenue",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
