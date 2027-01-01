import type en from "../en/tonight.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Vilken bar",
  barGone: "Baren på etiketten finns inte längre.",
  barAway: "{name} är undanställd.",
  all: "Alla barer",
  ready: "Går att göra nu",
  readyNone: "Inget går att göra här just nu.",
  fetch: "Går att göra om du hämtar något",
  short: "En ingrediens saknas",
  filter: "Filtrera",
  surprise: "Överraska mig",
  how: "Vad sägs om den här?",
  another: "En annan",
  emptyTitle: "Din bar är tom",
  emptyText: "Lägg till det du har hemma, så visas drinkarna du kan göra här.",
  emptyAdd: "Fyll baren",
  noMatch: "Inget som går att göra matchar filtret.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
