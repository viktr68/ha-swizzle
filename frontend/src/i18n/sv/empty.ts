import type en from "../en/empty.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Inget här ännu",
  log: "Här visas drinkarna du har gjort, de senaste först.",
  menus: "Här visas dina menyer.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
