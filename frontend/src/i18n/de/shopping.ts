import type en from "../en/shopping.ts";
import type { Translated } from "../types.ts";

export default {
  out: "Fehlt",
  outNone: "Nichts fehlt.",
  has: "{bar}: {name} vorhanden",
  sharedHas: "Für alle Bars vorhanden: {name}",
  bought: "Gekauft",
  boughtOne: "Wieder da: {name}",
  next: "Als Nächstes kaufen",
  nextHint: "Was ein einziger Einkauf möglich macht, das Lohnendste zuerst.",
  nextNone: "Kein einzelner Einkauf macht einen weiteren Drink möglich.",
  opens: { one: "Für {count} weiteres Rezept", other: "Für {count} weitere Rezepte" },
  away: "Noch da, aber weggeräumt: {bar}",
  all: "Alle {count} zeigen",
  add: "Auf die Einkaufsliste",
  listed: "Auf der Einkaufsliste: {name}",
  listedMany: "Auf der Einkaufsliste: {names}",
  listedAlready: "Schon auf der Einkaufsliste: {name}",
  ticked: "Auf deiner Liste abgehakt",
  tickedBack: "Als gekauft vermerkt",
  tickedNew: "Gekauft, aber noch in keiner Bar",
  tickedAdd: "Hinzufügen",
  tickedWhich: "Wohin kommt es?",
  tickedDismiss: "Nicht fragen",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
