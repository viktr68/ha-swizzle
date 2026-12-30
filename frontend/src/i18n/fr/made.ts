import type en from "../en/made.ts";
import type { Translated } from "../types.ts";

export default {
  squeeze: "à presser : {from}",
  equal_parts: "à faire soi-même, à parts égales : {from}",
  two_to_one: "à faire soi-même : deux parts de {a} pour une part de {b}",
  blend: "à mixer jusqu'à ce que ce soit lisse : {from}",
  separate: "prendre le blanc : {from}",
  spoon: "une cuillère à café de {from} fait aussi l'affaire",
  other: "à faire soi-même avec : {from}",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
