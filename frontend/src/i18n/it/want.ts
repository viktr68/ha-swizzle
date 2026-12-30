import type en from "../en/want.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Da provare",
  hint: "Drink da provare, ma anche birre e vini. Quando un drink di questa lista si può fare, è evidenziato in Stasera.",
  none: "La lista è ancora vuota.",
  listed: "Nella lista Da provare",
  what: "Un drink, una birra, un vino…",
  note: "Nota",
  add: "Aggiungi",
  done: "Fatto",
  doneOn: "Fatto: {date}",
  again: "Rimetti in lista",
  remove: "Togli {name} dalla lista",
  removed: "Hai tolto {name} dalla lista",
  ticked: "{name}: fatto",
  added: "{name}: nella lista",
  by: "Aggiunto da {name}",
  doneList: { one: "{count} fatto", other: "{count} fatti" },
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
