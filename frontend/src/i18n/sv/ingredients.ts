import type en from "../en/ingredients.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Ingredienser",
  about: "Om ingrediensen",
  which: "Vilka ingredienser",
  all: "Alla",
  home: "Hemma",
  own: "Egna",
  addOwn: "Lägg till en egen",
  yours: "Egen ingrediens",
  ownNone: "Inga än. Lägg till det som Swizzle saknar, eller något du gör själv.",
  homeNone: "Det finns inget hemma.",
  staple: "Antas finnas hemma.",
  gone: "Den här ingrediensen finns inte längre.",
  onBottles: "På flaskor: {names}",
  notAs: "Räknas bara när ett recept vill ha just den, inte som {name}.",
  counts: "Vad som räknas som det",
  countsHint: "Ett recept som vill ha {name} kan göras med vad som helst av det här.",
  kinds: "Sorter",
  made: "Kan göras",
  swaps: "Byten du tillåter",
  flavoured: "Smaksatta sorter",
  flavouredHint: "De räknas bara när ett recept vill ha just dem.",
  addTo: "Lägg till i en bar",
  drinks: "Drinkar med det",
  drinksNone: "Ingen drink använder det.",
  asksFor: "Receptet vill ha {name}",
  deleteHint: "En ingrediens som används i en bar eller ett recept går inte att ta bort.",
  homemade: "Att göra hemma",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
