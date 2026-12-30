import type en from "../en/fresh.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Zuerst aufbrauchen",
  none: "Gerade muss nichts aufgebraucht werden.",
  for: "Für",
  fetch: "etwas holen",
  dismiss: "Nicht jetzt",
  dismissed: "{name}: ausgeblendet bis zum nächsten Kaufen oder Öffnen",
  isDismissed: "Unter „Zuerst aufbrauchen“ ausgeblendet.",
  undismiss: "Dort wieder zeigen",
  pastTitle: "Nicht mehr frisch",
  past: "Nicht mehr frisch: {reason}",
  close: "Bald aufbrauchen: {reason}",
  one: "{name}, {reason}",
  opened: "{ago} geöffnet",
  made: "{ago} geöffnet oder gemacht",
  bought: "{ago} gekauft",
  bestBefore: "haltbar bis {date}",
  openedToday: "Heute geöffnet",
  madeToday: "Heute geöffnet oder gemacht",
  boughtToday: "Heute gekauft",
  openedNew: "Neu geöffnet",
  keeps: "Wie lange es hält",
  keepsFor: "{name}, kühl und verschlossen",
  usual: "Wie in Swizzle: {days}",
  itKeeps: "hält sich lange",
  ownDays: "Anzahl der Tage",
  howMany: "Wie viele Tage",
  days: { one: "{count} Tag", other: "{count} Tage" },
  hint: "Ein Hinweis zum Geschmack, kein Rat zur Lebensmittelsicherheit. Es gilt zuerst, was auf dem Etikett steht.",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["one"];
