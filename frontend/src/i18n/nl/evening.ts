import type en from "../en/evening.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Avonden",
  none: "Start een avond als er gasten komen: wat je dan maakt, blijft bij elkaar, met foto's en beoordelingen.",
  start: "Start een avond",
  startHint: "Wat je aan deze bar maakt, hoort erbij tot je de avond afsluit.",
  past: "Voeg een eerdere avond toe",
  add: "Voeg toe",
  edit: "Wijzig de avond",
  gone: "Deze avond is er niet meer.",
  since: "Bezig sinds {time}",
  on: "Nu bezig",
  end: "Sluit de avond af",
  endSure: "Nu afsluiten?",
  ended: "{name} is voorbij",
  started: "De avond is begonnen",
  name: "Hoe de avond heet",
  nameHint: "Laat leeg om de datum te gebruiken",
  bar: "Bar",
  menu: "Drankkaart",
  noMenu: "Geen drankkaart",
  from: "Begonnen",
  to: "Afgelopen",
  toHint: "Laat leeg zolang de avond bezig is.",
  notes: "Notities",
  made: "Wat er is gemaakt",
  madeNone: "Nog niets. Wat je maakt, verschijnt hier vanzelf.",
  count: { one: "{count} genoteerd", other: "{count} genoteerd" },
  rated: "Wat iedereen ervan vond",
  photos: "Foto's",
  delete: "Verwijder de avond",
  deleteHint: "Wat er is gemaakt, blijft in het logboek.",
  deleted: "{name} verwijderd",
  partOf: "Hoort bij",
  guestPage: "Gastenpagina",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["bar"];
