import type en from "../en/occasion.ts";
import type { Translated } from "../types.ts";

export default {
  welcome: "Willkommensdrinks",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
