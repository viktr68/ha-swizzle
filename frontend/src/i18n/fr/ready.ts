import type en from "../en/ready.ts";
import type { Translated } from "../types.ts";

export default {
  ready: "Faisable",
  readyAt: "Faisable : {bars}",
  fetch: "À aller chercher : {list}",
  fetchAt: "{bar}, à aller chercher : {list}",
  from: "{names} ({bar})",
  fetchFrom: "à aller chercher : {bar}",
  short: { one: "Il manque {count} ingrédient : {list}", other: "Il manque {count} ingrédients : {list}" },
  missing: "pas à la maison",
  missingBuy: "pas à la maison, à acheter : {name}",
  haveIt: "J’en ai",
  instead: "avec {name} à la place",
  strength: "Fort ou léger",
  anyStrength: "Forts et légers",
  strong: "Forts, {percent} % et plus",
  light: "Légers, moins de {percent} %",
  notEnough: "pas assez : il reste {left}",
  youHave: "Vous avez",
  keptOut: "Pas pour les cocktails",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
