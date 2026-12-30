import type en from "../en/evening.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Soirées",
  none: "Commencez une soirée quand vos invités arrivent : ce que vous préparez pendant ce temps est réuni, avec photos et notes.",
  start: "Commencer une soirée",
  startHint: "Ce que vous préparez à ce bar en fait partie, jusqu'à ce que vous la terminiez.",
  past: "Ajouter une soirée passée",
  add: "Ajouter",
  edit: "Modifier la soirée",
  gone: "Cette soirée n'existe plus.",
  since: "En cours depuis {time}",
  on: "En cours",
  end: "Terminer la soirée",
  endSure: "Terminer maintenant ?",
  ended: "Soirée terminée : {name}",
  started: "La soirée a commencé",
  name: "Nom de la soirée",
  nameHint: "Laissez vide pour utiliser la date",
  bar: "Bar",
  menu: "Carte",
  noMenu: "Sans carte",
  from: "Début",
  to: "Fin",
  toHint: "Laissez vide tant qu'elle est en cours.",
  notes: "Remarques",
  made: "Ce qui a été préparé",
  madeNone: "Rien pour l'instant. Ce que vous préparez s'affiche ici tout seul.",
  count: { one: "{count} au journal", other: "{count} au journal" },
  rated: "Ce que chacun en a pensé",
  photos: "Photos",
  delete: "Supprimer la soirée",
  deleteHint: "Ce qui a été préparé reste dans le journal.",
  deleted: "Supprimé : {name}",
  partOf: "Soirée :",
  guestPage: "Page des invités",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["bar", "photos"];
