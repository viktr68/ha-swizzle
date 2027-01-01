import type en from "../en/ready.ts";
import type { Translated } from "../types.ts";

export default {
  ready: "Te maken",
  readyAt: "Te maken bij {bars}",
  fetch: "Haal {list}",
  fetchAt: "Bij {bar}: haal {list}",
  from: "{names} bij {bar}",
  fetchFrom: "haal bij {bar}",
  short: { one: "Er ontbreekt één ingrediënt: {list}", other: "Er ontbreken {count} ingrediënten: {list}" },
  missing: "niet in huis",
  missingBuy: "niet in huis: koop {name}",
  haveIt: "Heb ik",
  instead: "met {name} in plaats daarvan",
  strength: "Sterk of licht",
  anyStrength: "Sterk en licht",
  strong: "Sterk, vanaf {percent}%",
  light: "Licht, onder {percent}%",
  notEnough: "niet genoeg: nog {left}",
  youHave: "Je hebt",
  keptOut: "Niet voor drankjes",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
