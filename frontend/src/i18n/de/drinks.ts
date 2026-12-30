import type en from "../en/drinks.ts";
import type { Translated } from "../types.ts";

export default {
  search: "Drink oder Zutat suchen",
  family: "Art des Drinks",
  allFamilies: "Alle Arten",
  occasion: "Anlass",
  allOccasions: "Jeder Anlass",
  spirit: "Basis",
  allSpirits: "Jede Basis",
  add: "Neuer Drink",
  noMatch: "Kein Drink passt.",
  found: { one: "{count} Drink", other: "{count} Drinks" },
  versions: { one: "{count} Version", other: "{count} Versionen" },
  versionOf: "Version von {name}",
  hidden: { one: "{count} ausgeblendeter Drink", other: "{count} ausgeblendete Drinks" },
  gone: "Diesen Drink gibt es nicht mehr.",
  which: "Versionen",
  house: "Hausversion",
  setHouse: "Zur Hausversion machen",
  houseSet: "Jetzt die Hausversion: {name}",
  alsoCalled: "Heißt auch {names}",
  riffOf: "Abwandlung von",
  riffs: "Abwandlungen davon",
  by: "Von {name}",
  make: "Mixen",
  tweak: "Neue Version",
  editVersion: "Version bearbeiten",
  editDrink: "Name und Art bearbeiten",
  deleteVersion: "Diese Version löschen",
  deleteDrink: "Drink samt Versionen löschen",
  versionDeleted: "{name} gelöscht",
  hide: "Drink ausblenden",
  show: "Wieder einblenden",
  isHidden: "{name} ausgeblendet",
  hiddenNote: "Dieser Drink ist in der Liste ausgeblendet.",
  favourite: "Favorit",
  favourites: "Favoriten",
  unmade: "Noch nie gemixt",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
