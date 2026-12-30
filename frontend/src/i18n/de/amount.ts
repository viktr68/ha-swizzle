import type en from "../en/amount.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Wie viel noch da ist",
  hint: "Wenn du den Überblick behalten willst, gib an, wie groß die Flasche ist. Drinks, die du einträgst, werden dann abgezogen.",
  sizeTitle: "Größe",
  sizeHintCounted: "Wie groß jedes Stück ist, damit für eingetragene Drinks die richtige Anzahl abgezogen wird.",
  size: "Größe der Flasche, {unit}",
  sizeEach: "Größe pro Stück, {unit}",
  unknown: "Noch nicht angegeben",
  of: "Etwa {left} von {size}",
  byEye: "Nach Augenmaß",
  typed: "Oder eingeben, {unit}",
  stop: "Nicht mehr mitrechnen",
  now: "So ist es jetzt",
  nowLeft: "{name}: noch {amount}",
  new: "Neu, ungeöffnet",
  empty: "Leer",
  weigh: "Wiegen",
  which: "Was du wiegst",
  emptyKnown: "Die leere Flasche wiegt {weight}.",
  emptyWorkedOut: "Die leere Flasche wiegt etwa {weight}, berechnet aus einer vollen.",
  emptyUnknown: "Wieg die Flasche einmal, wenn sie neu oder wenn sie leer ist. Danach verrät ihr Gewicht, wie viel noch da ist.",
  grams: "{n} g",
  ounces: "{n} oz",
  shownGrams: "Was die Waage zeigt, g",
  shownOunces: "Was die Waage zeigt, oz (Gewicht)",
  read: "Waage ablesen",
  looksEmpty: "So viel wiegt die leere Flasche. Ist sie leer?",
  markOut: "Als „Fehlt“ markieren",
  alike: "Wieg sie jedes Mal gleich: mit oder ohne Verschluss oder Ausgießer.",
  density: "Wie schwer es ist",
  densityHint: "Damit wird Gewicht in ml umgerechnet. Gilt für alles dieser Sorte: {name}.",
  perMl: "Gramm pro ml",
  densityUsual: "Zurück zum üblichen Wert",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["grams", "ounces"];
