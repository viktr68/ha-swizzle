import type en from "../en/evening.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Kvällar",
  none: "Starta en kväll när gästerna kommer: det ni gör medan den pågår samlas, med foton och betyg.",
  start: "Starta en kväll",
  startHint: "Det ni gör vid den här baren kommer med, tills ni avslutar den.",
  past: "Lägg till en som har varit",
  add: "Lägg till",
  edit: "Redigera kvällen",
  gone: "Den här kvällen finns inte längre.",
  since: "Pågår sedan {time}",
  on: "Pågår nu",
  end: "Avsluta kvällen",
  endSure: "Avsluta nu?",
  ended: "{name} är över",
  started: "Kvällen har börjat",
  name: "Vad den ska heta",
  nameHint: "Lämna tomt, så blir det datumet",
  bar: "Bar",
  menu: "Meny",
  noMenu: "Ingen meny",
  from: "Började",
  to: "Slutade",
  toHint: "Lämna tomt medan den pågår.",
  notes: "Anteckningar",
  made: "Vad som gjordes",
  madeNone: "Inget än. Det ni gör dyker upp här av sig självt.",
  count: { one: "{count} loggad", other: "{count} loggade" },
  rated: "Vad alla tyckte",
  photos: "Foton",
  delete: "Radera kvällen",
  deleteHint: "Det som gjordes finns kvar i loggen.",
  deleted: "{name} har raderats",
  partOf: "En del av",
  guestPage: "Gästsida",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["bar"];
