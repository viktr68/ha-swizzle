import type en from "../en/amount.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Quanto ne resta",
  hint: "Se vuoi tenerne conto, indica la capacità della bottiglia. I drink che registri faranno poi scendere la quantità rimasta.",
  sizeTitle: "Capacità",
  sizeHintCounted: "Quanto contiene ogni pezzo, così i drink che registri ne tolgono il numero giusto.",
  size: "Capacità della bottiglia, {unit}",
  sizeEach: "Capacità di ogni pezzo, {unit}",
  unknown: "Non indicato",
  of: "Circa {left} su {size}",
  byEye: "A occhio",
  typed: "Oppure scrivilo, {unit}",
  stop: "Non tenerne più conto",
  now: "Com'è ora",
  nowLeft: "{name}: restano {amount}",
  new: "Nuova, chiusa",
  empty: "Vuota",
  weigh: "Pesala",
  which: "Che cosa stai pesando",
  emptyKnown: "La bottiglia vuota pesa {weight}.",
  emptyWorkedOut: "La bottiglia vuota pesa circa {weight}, secondo il calcolo fatto con una piena.",
  emptyUnknown: "Pesa la bottiglia una volta da nuova o da vuota. Da quel momento, il peso dice quanto ne resta.",
  grams: "{n} g",
  ounces: "{n} oz",
  shownGrams: "Cosa segna la bilancia, g",
  shownOunces: "Cosa segna la bilancia, oz (peso)",
  read: "Leggi la bilancia",
  looksEmpty: "È il peso della bottiglia vuota. È finita?",
  markOut: "Segna come finito",
  alike: "Pesala sempre allo stesso modo: con o senza tappo o versatore.",
  density: "Quanto è denso",
  densityHint: "Serve a convertire il peso in ml. Vale per tutti i prodotti di tipo {name}.",
  perMl: "Grammi per ml",
  densityUsual: "Torna al valore abituale",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["grams", "ounces"];
