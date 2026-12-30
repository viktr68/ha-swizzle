import type en from "../en/occasion.ts";
import type { Translated } from "../types.ts";

export default {
  welcome: "Welkomstdrankjes",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
