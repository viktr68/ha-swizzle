import type en from "../en/collections.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Collections",
  one: "Collection",
  any: "Toutes les collections",
  hint: "Vos propres groupes de cocktails, dans l'ordre que vous voulez. Les invités ne les voient jamais.",
  none: "Pas encore de collection. Créez-en une pour Noël, pour l'été ou pour les préférés de quelqu'un.",
  add: "Nouvelle collection",
  name: "Nom de la collection",
  nameHint: "p. ex. Noël",
  search: "Ajouter un cocktail",
  empty: "Elle ne contient encore aucun cocktail.",
  gone: "Cette collection n'existe plus.",
  delete: "Supprimer la collection",
  deleteHint: "Les cocktails ne sont pas supprimés.",
  toMenu: "En faire une carte",
  added: "{name} est maintenant dans {collection}",
  removed: "{name} n'est plus dans {collection}",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["title", "one"];
