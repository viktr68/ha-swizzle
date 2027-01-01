import type en from "../en/shopping.ts";
import type { Translated } from "../types.ts";

export default {
  out: "Op",
  outNone: "Niets is op.",
  has: "{bar} heeft {name}",
  sharedHas: "Er is {name} voor alle bars",
  bought: "Gekocht",
  boughtOne: "{name} is er weer",
  next: "Volgende aankoop",
  nextHint: "Wat je met één aankoop erbij kunt maken, het meeste eerst.",
  nextNone: "Met één aankoop erbij kun je geen nieuw drankje maken.",
  opens: { one: "Maakt {count} recept mogelijk", other: "Maakt {count} recepten mogelijk" },
  away: "Er is nog wat bij {bar}, maar die bar is opgeborgen",
  all: "Toon alle {count}",
  add: "Zet op de boodschappenlijst",
  listed: "{name} staat op de boodschappenlijst",
  listedMany: "Op de boodschappenlijst: {names}",
  listedAlready: "{name} stond al op de boodschappenlijst",
  ticked: "Afgevinkt op je lijst",
  tickedBack: "Genoteerd als gekocht",
  tickedNew: "Gekocht, maar nog in geen enkele bar",
  tickedAdd: "Voeg toe",
  tickedWhich: "Waar hoort het?",
  tickedDismiss: "Niet vragen",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
