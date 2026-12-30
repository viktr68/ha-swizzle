import type en from "../en/fresh.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Gebruik deze eerst",
  none: "Er hoeft nu niets op.",
  for: "Voor",
  fetch: "iets halen",
  dismiss: "Niet nu",
  dismissed: "{name}: weggelaten tot je weer koopt of opent",
  isDismissed: "Staat niet bij “Gebruik deze eerst”.",
  undismiss: "Toon het daar weer",
  pastTitle: "Beste tijd voorbij",
  past: "Beste tijd voorbij: {reason}",
  close: "Gebruik dit snel: {reason}",
  one: "{name}, {reason}",
  opened: "geopend {ago}",
  made: "geopend of gemaakt {ago}",
  bought: "gekocht {ago}",
  bestBefore: "houdbaar tot {date}",
  openedToday: "Vandaag geopend",
  madeToday: "Vandaag geopend of gemaakt",
  boughtToday: "Vandaag gekocht",
  openedNew: "Een nieuwe geopend",
  keeps: "Hoelang het goed blijft",
  keepsFor: "{name}, gekoeld en gesloten",
  usual: "Zoals Swizzle het heeft: {days}",
  itKeeps: "blijft goed",
  ownDays: "Een aantal dagen",
  howMany: "Hoeveel dagen",
  days: { one: "{count} dag", other: "{count} dagen" },
  hint: "Een richtlijn voor de smaak, geen advies over voedselveiligheid. Wat op het etiket staat, gaat voor.",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["one"];
