import type en from "../en/bar.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Quel bar",
  all: "Tout",
  add: "Ajouter",
  groupBy: "Grouper par",
  byKind: "Par type",
  byPlace: "Par lieu",
  noPlace: "Sans lieu",
  placeGone: "Ce lieu n'existe plus.",
  placeEmpty: "Il n'y a rien ici.",
  have: "En stock",
  low: "Stock bas",
  out: "En rupture",
  statusOf: "Ce qu'il y a en stock : {name}",
  spares: { one: "{count} en réserve", other: "{count} en réserve" },
  count: { one: "il en reste {count}", other: "il en reste {count}" },
  opened: "ouverture : {date}",
  bestBefore: "à consommer avant le {date}",
  sparesLeft: { one: "Il y en a {count} en réserve.", other: "Il y en a {count} en réserve." },
  openSpare: "En ouvrir une",
  statusSet: "{name} : {status}",
  emptyTitle: "Ce bar est vide",
  emptyText: "Ajoutez ce que vous avez : bouteilles, softs, citrons verts. Un appui pour chacun.",
  emptyAdd: "Ajouter les premiers produits",
  awayTitle: "Bars rangés",
  awayNote: "Ce bar est rangé. Son contenu ne compte nulle part tant que vous ne l'avez pas ressorti.",
  bringBack: "Le ressortir",
  broughtBack: "{name} est de retour. Vérifiez ce qui est encore bon.",
  items: { one: "{count} produit", other: "{count} produits" },
  left: "il reste {amount}",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
