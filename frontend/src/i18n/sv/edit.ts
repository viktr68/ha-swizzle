import type en from "../en/edit.ts";
import type { Translated } from "../types.ts";

export default {
  newDrink: "Ny drink",
  editDrink: "Ändra {name}",
  newVersion: "Ny version av {name}",
  basedOn: "Utgår från {name}. Ändra det du vill; originalet är kvar som det är.",
  name: "Namn",
  aliases: "Andra namn, med komma emellan",
  families: "Sorts drink",
  riffOf: "En variant på",
  versionName: "Versionens namn",
  versionHint: "t.ex. Mindre söt",
  firstVersion: "Husets",
  addLine: "Lägg till en ingrediens",
  addGarnish: "Lägg till garnering",
  amount: "Mängd",
  unit: "Enhet",
  badAmount: "Skriv ett tal, som 22,5 eller 3/4",
  swap: "Byt {name}",
  more: "Mer om {name}",
  remove: "Ta bort {name}",
  up: "Flytta upp",
  how: "Vad som görs med den",
  optional: "Kan uteslutas",
  note: "Kommentar, t.ex. kyld",
  bottle: "Vilken flaska",
  anyBottle: "Vilken som helst",
  pick: "Vilken ingrediens?",
  glassText: "Vilket glas, med egna ord",
  source: "Var det kommer ifrån",
  sourceHint: "En bok, en bar, en person",
  changes: "Det du har ändrat",
  save: "Spara versionen",
  saveDrink: "Spara drinken",
  saved: "{name} sparad",
  readOnly: "Bara den som får ändra i baren kan ändra recept.",
  howMade: "Hur {name} gjordes",
  howMadeHint: "Ändra det som var annorlunda den här gången. Receptet är kvar som det är.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
