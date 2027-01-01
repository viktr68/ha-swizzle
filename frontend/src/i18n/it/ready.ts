import type en from "../en/ready.ts";
import type { Translated } from "../types.ts";

export default {
  ready: "Si può fare",
  readyAt: "Si può fare qui: {bars}",
  fetch: "Prendi {list}",
  fetchAt: "{bar}: prendi {list}",
  from: "{names} da {bar}",
  fetchFrom: "da prendere in {bar}",
  short: { one: "Manca una cosa: {list}", other: "Mancano {count} cose: {list}" },
  missing: "non in casa",
  missingBuy: "non in casa: compra {name}",
  haveIt: "Ce l’ho",
  instead: "al suo posto {name}",
  strength: "Forte o leggero",
  anyStrength: "Forti e leggeri",
  strong: "Forti, {percent}% o più",
  light: "Leggeri, meno di {percent}%",
  notEnough: "non basta: restano {left}",
  youHave: "Hai",
  keptOut: "Non per i drink",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
