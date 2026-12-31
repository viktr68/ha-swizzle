import type en from "../en/shopping.ts";
import type { Translated } from "../types.ts";

export default {
  out: "Slut",
  outNone: "Inget är slut.",
  has: "{bar} har {name}",
  sharedHas: "Det finns {name} för alla barer",
  bought: "Köpt",
  boughtOne: "{name} finns igen",
  next: "Köp härnäst",
  nextHint: "Vad ett enda köp skulle göra möjligt, det bästa först.",
  nextNone: "Inget enskilt köp ger en drink till.",
  opens: { one: "Ger {count} recept till", other: "Ger {count} recept till" },
  away: "Det finns i {bar}, som är undanställd",
  all: "Visa alla {count}",
  add: "Lägg till på inköpslistan",
  listed: "{name} står på inköpslistan",
  listedMany: "På inköpslistan: {names}",
  listedAlready: "{name} stod redan på inköpslistan",
  ticked: "Avbockat på din lista",
  tickedBack: "Markerat som köpt",
  tickedNew: "Köpt, men inte i någon bar än",
  tickedAdd: "Lägg till",
  tickedWhich: "Vart ska det?",
  tickedDismiss: "Fråga inte",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
