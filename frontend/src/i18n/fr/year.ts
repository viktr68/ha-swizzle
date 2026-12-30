import type en from "../en/year.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Votre année {year}",
  which: "Quelle année",
  notYet: "Le retour sur {year} ouvre en décembre.",
  none: "Il n'y a rien dans le journal pour {year}.",
  tried: { one: "{count} nouveau cocktail goûté", other: "{count} nouveaux cocktails goûtés" },
  most: "Préparé le plus souvent",
  favourites: "Vos favoris préparés cette année-là",
  changed: "La version qui a le plus changé",
  changedFrom: "Modifiée à partir de {name}",
  evenings: { one: "{count} soirée", other: "{count} soirées" },
  photos: { one: "{count} photo", other: "{count} photos" },
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["photos"];
