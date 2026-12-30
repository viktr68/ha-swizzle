import type en from "../en/how.ts";
import type { Translated } from "../types.ts";

export default {
  none: "Blandas med resten",
  muddle: "Mosas",
  float: "Läggs överst",
  rim: "På glasets kant",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
