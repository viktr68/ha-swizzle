import type en from "../en/print.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Imprimer la carte",
  style: "Style",
  classic: "Classique",
  plain: "Simple",
  heading: "Titre",
  ingredients: "Ingrédients",
  glass: "Verre",
  strength: "Degré d'alcool",
  drawing: "Dessin du verre",
  print: "Imprimer",
  share: "Partager en image",
  save: "Enregistrer en image",
  making: "Création de l'image…",
  failed: "Impossible de créer l'image.",
  madeHere: "Créée sur cet appareil ; Swizzle ne l'envoie nulle part.",
  hold: "Si elle ne s'enregistre pas, maintenez le doigt sur l'image.",
  inApp: "L'application Home Assistant ne peut pas imprimer. Enregistrez en image, ou ouvrez Swizzle dans un navigateur.",
  card: "Fiche recette",
  cardHint: "La recette en image, à envoyer à un ami.",
  look: "Couleurs",
  light: "Clair",
  dark: "Sombre",
  picture: "Image",
  photo: "Photo",
  studio: "Image de studio",
  drawn: "Dessin du verre",
  also: "Afficher aussi",
  tickVersion: "Le nom de la version",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["style", "photo"];
