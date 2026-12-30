import type en from "../en/occasion.ts";
import type { Translated } from "../types.ts";

export default {
  welcome: "Drink di benvenuto",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
