import type en from "../en/drinks.ts";
import type { Translated } from "../types.ts";

export default {
  search: "Zoek een drankje of ingrediënt",
  family: "Soort drankje",
  allFamilies: "Alle soorten",
  occasion: "Gelegenheid",
  allOccasions: "Elke gelegenheid",
  spirit: "Op basis van",
  allSpirits: "Elke sterkedrank",
  add: "Nieuw drankje",
  noMatch: "Geen drankje gevonden.",
  found: { one: "{count} drankje", other: "{count} drankjes" },
  versions: { one: "{count} versie", other: "{count} versies" },
  versionOf: "Versie van {name}",
  hidden: { one: "{count} verborgen drankje", other: "{count} verborgen drankjes" },
  gone: "Dit drankje is er niet meer.",
  which: "Versies",
  house: "huisversie",
  setHouse: "Maak dit de huisversie",
  houseSet: "{name} is nu de huisversie",
  alsoCalled: "Ook bekend als {names}",
  riffOf: "Een variatie op",
  riffs: "Variaties hierop",
  by: "Van {name}",
  make: "Maak",
  tweak: "Nieuwe versie",
  editVersion: "Wijzig versie",
  editDrink: "Wijzig naam en soort",
  deleteVersion: "Verwijder deze versie",
  deleteDrink: "Verwijder het drankje en alle versies",
  versionDeleted: "{name} verwijderd",
  hide: "Verberg dit drankje",
  show: "Toon weer",
  isHidden: "{name} is verborgen",
  hiddenNote: "Dit drankje is verborgen in de lijst.",
  favourite: "Favoriet",
  favourites: "Favorieten",
  unmade: "Nog niet gemaakt",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
