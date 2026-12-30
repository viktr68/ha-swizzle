import type en from "../en/drinks.ts";
import type { Translated } from "../types.ts";

export default {
  search: "Sök en drink eller en ingrediens",
  family: "Sorts drink",
  allFamilies: "Alla sorter",
  occasion: "Tillfälle",
  allOccasions: "Alla tillfällen",
  spirit: "Görs på",
  allSpirits: "Vilken sprit som helst",
  add: "Ny drink",
  noMatch: "Ingen drink stämmer.",
  found: { one: "{count} drink", other: "{count} drinkar" },
  versions: { one: "{count} version", other: "{count} versioner" },
  versionOf: "Version av {name}",
  hidden: { one: "{count} dold drink", other: "{count} dolda drinkar" },
  gone: "Den här drinken finns inte längre.",
  which: "Versioner",
  house: "husets version",
  setHouse: "Gör till husets version",
  houseSet: "{name} är nu husets version",
  alsoCalled: "Kallas också {names}",
  riffOf: "En variant på",
  riffs: "Varianter på den",
  by: "Av {name}",
  make: "Gör den",
  tweak: "Ny version",
  editVersion: "Ändra versionen",
  editDrink: "Ändra namn och sort",
  deleteVersion: "Ta bort versionen",
  deleteDrink: "Ta bort drinken och dess versioner",
  versionDeleted: "{name} borttagen",
  hide: "Dölj drinken",
  show: "Visa igen",
  isHidden: "{name} är dold",
  hiddenNote: "Drinken är dold i listan.",
  favourite: "Favorit",
  favourites: "Favoriter",
  unmade: "Inte gjorda än",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
