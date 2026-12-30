import type en from "../en/year.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Jouw jaar {year}",
  which: "Welk jaar",
  notYet: "De terugblik op {year} opent in december.",
  none: "Er staat niets in het logboek uit {year}.",
  tried: { one: "{count} nieuw drankje geprobeerd", other: "{count} nieuwe drankjes geprobeerd" },
  most: "Het vaakst gemaakt",
  favourites: "Je favorieten die dat jaar zijn gemaakt",
  changed: "De versie die het meest veranderde",
  changedFrom: "Veranderd ten opzichte van {name}",
  evenings: { one: "{count} avond", other: "{count} avonden" },
  photos: { one: "{count} foto", other: "{count} foto's" },
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
