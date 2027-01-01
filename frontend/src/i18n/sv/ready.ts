import type en from "../en/ready.ts";
import type { Translated } from "../types.ts";

export default {
  ready: "Klar att göra",
  readyAt: "Klar att göra: {bars}",
  fetch: "Hämta {list}",
  fetchAt: "{bar}: hämta {list}",
  from: "{names} från {bar}",
  fetchFrom: "hämta från {bar}",
  short: { one: "En sak saknas: {list}", other: "{count} saker saknas: {list}" },
  missing: "finns inte hemma",
  missingBuy: "finns inte hemma: köp {name}",
  haveIt: "Har hemma",
  instead: "med {name} i stället",
  strength: "Stark eller lätt",
  anyStrength: "Starka och lätta",
  strong: "Starka, från {percent} %",
  light: "Lätta, under {percent} %",
  notEnough: "räcker inte: {left} kvar",
  youHave: "Du har",
  keptOut: "Hålls utanför drinkar",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
