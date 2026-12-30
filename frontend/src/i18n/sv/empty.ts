import type en from "../en/empty.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Inget här ännu",
  tonight: "Här visas drinkarna du kan göra just nu.",
  drinks: "Här visas dina recept, varje drink med sina versioner.",
  bar: "Här visas det du har hemma, från flaskor till limefrukter.",
  shopping: "Här visas det som är slut och det som är värt att köpa härnäst.",
  log: "Här visas drinkarna du har gjort, de senaste först.",
  menus: "Här visas dina menyer.",
  settings: "Det finns inget att ställa in ännu.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
