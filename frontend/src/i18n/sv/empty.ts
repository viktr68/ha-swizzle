import type en from "../en/empty.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Inget här ännu",
  tonight: "Här visas drinkarna du kan göra just nu.",
  drinks: "Här visas dina recept, varje drink med sina versioner.",
  shopping: "Här visas det som är slut och det som är värt att köpa härnäst.",
  log: "Här visas drinkarna du har gjort, de senaste först.",
  menus: "Här visas dina menyer.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
