import type en from "../en/fresh.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Da usare prima",
  none: "Al momento non c'è nulla da consumare in fretta.",
  for: "Per",
  fetch: "prendi qualcosa",
  dismiss: "Non ora",
  dismissed: "{name}: non compare più fino al prossimo acquisto o alla prossima apertura",
  isDismissed: "Non compare in Da usare prima.",
  undismiss: "Mostralo di nuovo lì",
  pastTitle: "Non più al meglio",
  past: "Non più al meglio: {reason}",
  close: "Da usare presto: {reason}",
  one: "{name}, {reason}",
  opened: "apertura {ago}",
  made: "apertura o preparazione {ago}",
  bought: "acquisto {ago}",
  bestBefore: "da consumare entro {date}",
  openedToday: "Aperto oggi",
  madeToday: "Aperto o preparato oggi",
  boughtToday: "Comprato oggi",
  openedNew: "Ne ho aperto uno nuovo",
  keeps: "Quanto si conserva",
  keepsFor: "{name}, al freddo e ben chiuso",
  usual: "Come indicato da Swizzle: {days}",
  itKeeps: "si conserva a lungo",
  ownDays: "Un numero di giorni",
  howMany: "Quanti giorni",
  days: { one: "{count} giorno", other: "{count} giorni" },
  hint: "Un'indicazione sul gusto, non un consiglio di sicurezza alimentare. Vale prima di tutto quello che dice l'etichetta.",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["one"];
