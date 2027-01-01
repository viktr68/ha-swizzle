import type en from "../en/ingredients.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Ingrédients",
  about: "À propos de cet ingrédient",
  which: "Quels ingrédients",
  all: "Tous",
  home: "À la maison",
  own: "Les vôtres",
  addOwn: "Ajouter le vôtre",
  yours: "Votre propre ingrédient",
  ownNone: "Aucun pour l'instant. Ajoutez ce que Swizzle n'a pas, ou ce que vous faites vous-même.",
  homeNone: "Il n'y en a pas à la maison.",
  staple: "En principe à la maison.",
  gone: "Cet ingrédient n'existe plus.",
  onBottles: "Sur les bouteilles : {names}",
  notAs: "Ne compte que si une recette le demande, pas comme « {name} ».",
  counts: "Ce qui en tient lieu",
  countsHint: "Une recette qui demande « {name} » peut se faire avec chacun de ceux-ci.",
  kinds: "Variétés",
  made: "À faire soi-même",
  swaps: "Remplacements que vous acceptez",
  flavoured: "Variétés aromatisées",
  flavouredHint: "Elles ne comptent que si une recette les demande.",
  addTo: "Ajouter à un bar",
  drinks: "Cocktails qui en contiennent",
  drinksNone: "Aucun cocktail n'en contient.",
  asksFor: "La recette demande : {name}",
  deleteHint: "Un ingrédient utilisé dans un bar ou une recette ne peut pas être supprimé.",
  homemade: "À faire à la maison",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
