import type en from "../en/tonight.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Quel bar",
  barGone: "Le bar de cette étiquette n'existe plus.",
  barAway: "{name} est rangé.",
  all: "Tous les bars",
  ready: "Faisables maintenant",
  readyNone: "Aucun cocktail n'est faisable ici pour le moment.",
  fetch: "Faisables en allant chercher quelque chose",
  short: "Il manque un ingrédient",
  filter: "Filtrer",
  surprise: "Surprenez-moi",
  how: "Et pourquoi pas celui-ci ?",
  another: "Un autre",
  emptyTitle: "Votre bar est vide",
  emptyText: "Ajoutez ce que vous avez à la maison : les cocktails faisables s'affichent ici.",
  emptyAdd: "Remplir le bar",
  noMatch: "Rien de faisable ne correspond au filtre.",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
