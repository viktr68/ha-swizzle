import type en from "../en/item.ts";
import type { Translated } from "../types.ts";

export default {
  gone: "Ce produit n'est plus dans le bar.",
  label: "Nom sur l'étiquette",
  labelHint: "p. ex. Absolut",
  producer: "Producteur",
  vintage: "Millésime",
  ingredient: "Ce que c'est",
  status: "État du stock",
  spares: "Réserve non ouverte",
  count: "Combien",
  countHint: "Laissez vide si vous ne les comptez pas",
  place: "Lieu",
  bought: "Acheté ou fait le",
  opened: "Ouvert le",
  bestBefore: "À consommer avant le",
  abv: "Alcool, %",
  serve: "Servi tel quel",
  serveHint: "Comme une bière, un verre de vin ou un cola. Il peut quand même entrer dans un cocktail.",
  notes: "Remarques",
  saved: "Enregistré",
  move: "Déplacer",
  moveTo: "Déplacer vers",
  moveHow: "Quelle quantité",
  moveAll: "Tout",
  moveSpares: { one: "{count} en réserve", other: "{count} en réserve" },
  moveCount: { one: "{count} seulement", other: "{count} seulement" },
  moved: "Déplacé : {name} → {bar}",
  nowShared: "{name} : désormais en commun pour tous les bars",
  deleteHint: "S'il n'y en a simplement plus, marquez-le plutôt comme épuisé.",
  deleted: "Supprimé : {name}",
  glass: "Verre",
  glassAuto: "Comme d'habitude : {glass}",
  glassEvery: "Pour tous les produits de ce type ({name}), pas seulement celui-ci",
  unmixed: "Ne pas utiliser en cocktail",
  unmixedHint: "Aucune recette n’en tient compte ni ne la propose. Pour une bouteille qui se boit seulement telle quelle.",
  isUnmixed: "pas pour les cocktails",
  ways: "Comment le servir",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
