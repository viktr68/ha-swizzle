import type en from "../en/amount.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Ce qu'il reste",
  hint: "Pour suivre ce qu'il reste, indiquez la taille de la bouteille. Les cocktails ajoutés au journal font alors baisser le niveau.",
  sizeTitle: "Taille",
  sizeHintCounted: "La taille de chaque unité, pour que les cocktails ajoutés au journal en retirent le bon nombre.",
  size: "Taille de la bouteille, {unit}",
  sizeEach: "Taille de chaque unité, {unit}",
  unknown: "Pas encore défini",
  of: "Environ {left} sur {size}",
  byEye: "À l'œil",
  typed: "Ou saisissez-le, {unit}",
  stop: "Ne plus suivre",
  now: "Telle quelle",
  nowLeft: "{name} : il reste {amount}",
  new: "Neuve, non ouverte",
  empty: "Vide",
  weigh: "Peser",
  which: "Ce que vous pesez",
  emptyKnown: "La bouteille vide pèse {weight}.",
  emptyWorkedOut: "La bouteille vide pèse environ {weight}, d'après le poids d'une pleine.",
  emptyUnknown: "Pesez la bouteille une fois, neuve ou vide. Ensuite, son poids indique ce qu'il reste.",
  grams: "{n} g",
  ounces: "{n} oz",
  shownGrams: "Ce qu'affiche la balance, g",
  shownOunces: "Ce qu'affiche la balance, oz (poids)",
  read: "Lire la balance",
  looksEmpty: "C'est le poids de la bouteille vide. Est-elle finie ?",
  markOut: "Marquer comme épuisé",
  alike: "Pesez-la toujours de la même façon : avec ou sans le bouchon ou le bec verseur.",
  density: "Masse volumique",
  densityHint: "Sert à convertir le poids en ml. Vaut pour tous les produits de ce type : {name}.",
  perMl: "Grammes par ml",
  densityUsual: "Valeur habituelle",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["grams", "ounces"];
