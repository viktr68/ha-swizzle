import type en from "../en/want.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Wil ik maken",
  hint: "Drankjes om te proberen, en ook bieren en wijnen. Een drankje van deze lijst krijgt een markering in Vanavond als je het kunt maken.",
  none: "Nog niets op de lijst.",
  listed: "Op de lijst “Wil ik maken”",
  what: "Een drankje, een bier, een wijn…",
  note: "Notitie",
  add: "Voeg toe",
  done: "Gedaan",
  doneOn: "Gedaan {date}",
  again: "Wil ik weer",
  remove: "Haal {name} van de lijst",
  removed: "{name} is van de lijst gehaald",
  ticked: "{name} is gedaan",
  added: "{name} staat op de lijst",
  by: "Toegevoegd door {name}",
  doneList: { one: "{count} gedaan", other: "{count} gedaan" },
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
