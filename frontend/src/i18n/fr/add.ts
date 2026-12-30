import type en from "../en/add.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Ajouter au bar",
  to: "Ajouter à",
  search: "Chercher, p. ex. gin ou citrons verts",
  addOne: "Ajouter {name}",
  there: "Dans le bar",
  thereOut: "En rupture",
  added: "Ajouté : {name}",
  details: "Détails",
  staple: "en principe à la maison",
  noMatch: "Rien ne porte ce nom.",
  own: "Créer l'ingrédient « {name} »",
  ownName: "Nom",
  ownUnder: "Qu'est-ce que c'est ?",
  ownPick: "Choisir…",
  ownOther: "{kind} : autre chose",
  flavoured: "Aromatisé",
  flavouredHint: "Comme une vodka au poivre. Une recette qui demande « {name} » ne peut alors pas se faire avec, seulement une recette qui demande précisément cet ingrédient.",
  ownHint: "Choisissez ce qui s'en rapproche le plus. Une recette qui demande du gin peut alors se faire aussi avec votre gin à vous.",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
