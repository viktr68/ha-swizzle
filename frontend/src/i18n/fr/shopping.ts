import type en from "../en/shopping.ts";
import type { Translated } from "../types.ts";

export default {
  out: "En rupture",
  outNone: "Rien n'est en rupture.",
  has: "En stock ({bar}) : {name}",
  sharedHas: "En stock (tous les bars) : {name}",
  bought: "Acheté",
  boughtOne: "De nouveau en stock : {name}",
  next: "Prochain achat",
  nextHint: "Ce qu'un seul achat vous permettrait de faire, le plus utile d'abord.",
  nextNone: "Aucun achat ne permettrait à lui seul un cocktail de plus.",
  opens: { one: "Permet {count} recette de plus", other: "Permet {count} recettes de plus" },
  away: "Il y en a dans un bar rangé : {bar}",
  all: "Tout afficher ({count})",
  add: "Ajouter à la liste de courses",
  listed: "{name} est sur la liste de courses",
  listedMany: "Sur la liste de courses : {names}",
  listedAlready: "{name} était déjà sur la liste de courses",
  ticked: "Coché sur votre liste",
  tickedBack: "Noté comme acheté",
  tickedNew: "Acheté, mais dans aucun bar pour l'instant",
  tickedAdd: "Ajouter",
  tickedWhich: "Où le ranger ?",
  tickedDismiss: "Ne pas demander",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
