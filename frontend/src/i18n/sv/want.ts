import type en from "../en/want.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Vill göra",
  hint: "Drinkar att prova, och öl och vin också. En drink härifrån märks ut i Ikväll när den går att göra.",
  none: "Inget på listan än.",
  listed: "På listan Vill göra",
  what: "En drink, en öl, ett vin…",
  note: "Anteckning",
  add: "Lägg till",
  done: "Klar",
  doneOn: "Klar {date}",
  again: "Vill göra igen",
  remove: "Ta bort {name} från listan",
  removed: "{name} har tagits bort från listan",
  ticked: "{name} är klar",
  added: "{name} är på listan",
  by: "Tillagd av {name}",
  doneList: { one: "{count} klar", other: "{count} klara" },
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
