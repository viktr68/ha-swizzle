import type en from "../en/year.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Ditt år {year}",
  which: "Vilket år",
  notYet: "Tillbakablicken på {year} öppnar i december.",
  none: "Det finns inget i loggen från {year}.",
  tried: { one: "{count} ny drink provad", other: "{count} nya drinkar provade" },
  most: "Gjordes oftast",
  favourites: "Dina favoriter som gjordes det året",
  changed: "Versionen som ändrades mest",
  changedFrom: "Ändrad från {name}",
  evenings: { one: "{count} kväll", other: "{count} kvällar" },
  photos: { one: "{count} foto", other: "{count} foton" },
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
