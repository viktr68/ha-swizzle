import type en from "../en/tonight.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Welke bar",
  barGone: "De bar op dat label is er niet meer.",
  barAway: "{name} is opgeborgen.",
  all: "Alle bars",
  ready: "Nu te maken",
  readyNone: "Hier is nu niets te maken.",
  fetch: "Te maken als je iets haalt",
  short: "Er ontbreekt één ingrediënt",
  filter: "Filter",
  surprise: "Verras me",
  how: "Wat dacht je van deze?",
  another: "Een andere",
  emptyTitle: "Je bar is leeg",
  emptyText: "Voeg toe wat je in huis hebt, dan staat hier wat je kunt maken.",
  emptyAdd: "Vul de bar",
  noMatch: "Niets wat je kunt maken past bij het filter.",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["filter"];
