import type en from "../en/swap.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Faisables avec un remplacement",
  one: "{use} à la place de {for}",
  with: "Avec un remplacement : {list}",
  withAt: "{bar}, avec un remplacement : {list}",
  line: "à la place : {name}",
  settings: "Remplacements",
  hint: "Ce qui peut remplacer quoi dans une recette. Swizzle ne remplace jamais rien de lui-même, et le dit toujours quand il le fait. S'il y a plusieurs possibilités, il prend la première en stock.",
  asks: "Quand une recette demande",
  use: "ceci convient",
  atHome: "Dans vos bars",
  allow: "Autoriser le remplacement",
  allowed: "{use} convient à la place de {for}",
  removed: "{use} ne remplace plus {for}",
  offer: "Autre chose conviendrait ?",
  offerHint: "Swizzle s'en souvient, pour toutes les recettes. Vous pouvez revenir dessus dans les Paramètres.",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
