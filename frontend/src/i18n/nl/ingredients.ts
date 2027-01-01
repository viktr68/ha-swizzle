import type en from "../en/ingredients.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Ingrediënten",
  about: "Over dit ingrediënt",
  which: "Welke ingrediënten",
  all: "Alle",
  home: "In huis",
  own: "Eigen",
  addOwn: "Voeg een eigen ingrediënt toe",
  yours: "Eigen ingrediënt",
  ownNone: "Nog geen. Voeg toe wat Swizzle niet heeft, of iets wat je zelf maakt.",
  homeNone: "Niet in huis.",
  staple: "Heb je vast in huis.",
  gone: "Dit ingrediënt bestaat niet meer.",
  onBottles: "Op flessen: {names}",
  notAs: "Telt alleen mee als een recept hierom vraagt, niet als {name}.",
  counts: "Wat ervoor meetelt",
  countsHint: "Een recept dat om {name} vraagt, kun je met elk van deze maken.",
  kinds: "Soorten",
  made: "Zelf te maken",
  swaps: "Vervangers die je toestaat",
  flavoured: "Soorten met een smaakje",
  flavouredHint: "Ze tellen alleen mee als een recept erom vraagt.",
  addTo: "Voeg toe aan een bar",
  drinks: "Drankjes ermee",
  drinksNone: "Er is geen drankje mee.",
  asksFor: "Het recept vraagt om {name}",
  deleteHint: "Een ingrediënt dat in een bar of recept wordt gebruikt, kun je niet verwijderen.",
  homemade: "Om zelf te maken",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
