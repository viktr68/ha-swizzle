import type en from "../en/add.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Voeg toe aan de bar",
  to: "Voeg toe aan",
  search: "Zoek, bijv. gin of limoenen",
  addOne: "Voeg {name} toe",
  there: "In de bar",
  thereOut: "Op",
  added: "{name} toegevoegd",
  details: "Details",
  staple: "heb je vast in huis",
  noMatch: "Niets met die naam.",
  own: "Voeg “{name}” toe als eigen ingrediënt",
  ownName: "Naam",
  ownUnder: "Wat is het?",
  ownPick: "Kies…",
  ownOther: "{kind}: iets anders",
  flavoured: "Met smaakje",
  flavouredHint: "Zoals peperwodka. Die telt dan niet mee voor een recept dat om {name} vraagt, alleen voor een recept dat precies hierom vraagt.",
  ownHint: "Kies waar het het meest op lijkt. Een recept dat om gin vraagt, kan dan ook met je eigen gin.",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["details"];
