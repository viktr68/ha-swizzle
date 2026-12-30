import type en from "../en/drinks.ts";
import type { Translated } from "../types.ts";

export default {
  search: "Chercher un cocktail ou un ingrédient",
  family: "Type de cocktail",
  allFamilies: "Tous les types",
  occasion: "Occasion",
  allOccasions: "Toutes les occasions",
  spirit: "À base de",
  allSpirits: "Tous les alcools",
  add: "Nouveau cocktail",
  noMatch: "Aucun cocktail ne correspond.",
  found: { one: "{count} cocktail", other: "{count} cocktails" },
  versions: { one: "{count} version", other: "{count} versions" },
  versionOf: "Version du cocktail {name}",
  hidden: { one: "{count} cocktail masqué", other: "{count} cocktails masqués" },
  gone: "Ce cocktail n'existe plus.",
  which: "Versions",
  house: "version maison",
  setHouse: "Choisir comme version maison",
  houseSet: "Nouvelle version maison : {name}",
  alsoCalled: "Autres noms : {names}",
  riffOf: "Variante du cocktail",
  riffs: "Ses variantes",
  by: "Par {name}",
  make: "Préparer",
  tweak: "Nouvelle version",
  editVersion: "Modifier la version",
  editDrink: "Modifier le nom et le type",
  deleteVersion: "Supprimer cette version",
  deleteDrink: "Supprimer le cocktail et ses versions",
  versionDeleted: "Supprimé : {name}",
  hide: "Masquer ce cocktail",
  show: "Réafficher",
  isHidden: "Masqué : {name}",
  hiddenNote: "Ce cocktail est masqué dans la liste.",
  favourite: "Favori",
  favourites: "Favoris",
  unmade: "Jamais faits",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["occasion", "versions", "which"];
