import type en from "../en/photos.ts";
import type { Translated } from "../types.ts";

export default {
  add: "Ajouter une photo",
  addToDrink: "Ajouter une photo du cocktail",
  drinkHint: "Pour les versions qui n'ont pas leur propre photo.",
  addToVersion: "Ajouter une photo de cette version",
  ofVersion: "Cette photo montre {name}. Cette version n'en a pas à elle.",
  ofDrink: "Cette photo montre le cocktail. Cette version n'en a pas à elle.",
  studio: "Cette image est fournie avec Swizzle. Une photo à vous prend sa place.",
  studioOf: "Cette image montre {name} et est fournie avec Swizzle. Cette version n'a pas de photo à elle.",
  of: "Cette photo montre : {name}.",
  shared: "Cette image est fournie avec Swizzle.",
  delete: "Supprimer la photo",
  adding: "Ajout…",
  open: "Ouvrir la photo {n} sur {all}",
  photo: "Photo",
  close: "Fermer",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["photo"];
