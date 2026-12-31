import type en from "../en/shopping.ts";
import type { Translated } from "../types.ts";

export default {
  out: "Finiti",
  outNone: "Non è finito nulla.",
  has: "{bar} ha {name}",
  sharedHas: "Per tutti i bar hai {name}",
  bought: "Comprato",
  boughtOne: "{name}: di nuovo nel bar",
  next: "Prossimo acquisto",
  nextHint: "Che cosa potresti preparare con un solo acquisto, a partire da quello che rende di più.",
  nextNone: "Nessun acquisto da solo ti darebbe un drink in più.",
  opens: { one: "Ti dà {count} ricetta in più", other: "Ti dà {count} ricette in più" },
  away: "Ce n'è in {bar}, che è messo via",
  all: "Mostra tutti ({count})",
  add: "Aggiungi alla lista della spesa",
  listed: "{name}: nella lista della spesa",
  listedMany: "Nella lista della spesa: {names}",
  listedAlready: "{name}: già nella lista della spesa",
  ticked: "Spuntato nella tua lista",
  tickedBack: "Segnato come comprato",
  tickedNew: "Comprato, ma non è ancora in nessun bar",
  tickedAdd: "Aggiungi",
  tickedWhich: "Dove va?",
  tickedDismiss: "Non chiedere",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
