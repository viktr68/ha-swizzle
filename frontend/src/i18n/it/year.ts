import type en from "../en/year.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Il tuo anno {year}",
  which: "Quale anno",
  notYet: "Lo sguardo al {year} si apre a dicembre.",
  none: "Nel diario non c'è niente del {year}.",
  tried: { one: "{count} nuovo drink provato", other: "{count} nuovi drink provati" },
  most: "Preparato più spesso",
  favourites: "I tuoi preferiti preparati quell'anno",
  changed: "La versione cambiata di più",
  changedFrom: "Cambiata a partire da {name}",
  evenings: { one: "{count} serata", other: "{count} serate" },
  photos: { one: "{count} foto", other: "{count} foto" },
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
