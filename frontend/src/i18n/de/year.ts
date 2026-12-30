import type en from "../en/year.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Dein Jahr {year}",
  which: "Welches Jahr",
  notYet: "Der Rückblick auf {year} öffnet im Dezember.",
  none: "Aus {year} steht nichts im Logbuch.",
  tried: { one: "{count} neuer Drink probiert", other: "{count} neue Drinks probiert" },
  most: "Am häufigsten gemixt",
  favourites: "Deine Favoriten, die es in dem Jahr gab",
  changed: "Die Version, die sich am meisten geändert hat",
  changedFrom: "Geändert gegenüber {name}",
  evenings: { one: "{count} Abend", other: "{count} Abende" },
  photos: { one: "{count} Foto", other: "{count} Fotos" },
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
