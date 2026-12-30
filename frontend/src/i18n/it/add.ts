import type en from "../en/add.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Aggiungi al bar",
  to: "Aggiungi a",
  search: "Cerca, es. gin o lime",
  addOne: "Aggiungi {name}",
  there: "Nel bar",
  thereOut: "Finito",
  added: "Hai aggiunto {name}",
  details: "Dettagli",
  staple: "di solito c'è in casa",
  noMatch: "Non c'è nulla con questo nome.",
  own: "Aggiungi “{name}” come tuo ingrediente",
  ownName: "Nome",
  ownUnder: "Che cos'è?",
  ownPick: "Scegli…",
  ownOther: "{kind}: qualcos'altro",
  flavoured: "Aromatizzato",
  flavouredHint: "Come una vodka al pepe. Per una ricetta che chiede {name} non andrà bene: solo per una che chiede proprio questo.",
  ownHint: "Scegli la cosa a cui somiglia di più. Così, per una ricetta che chiede gin, andrà bene anche il tuo gin.",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
