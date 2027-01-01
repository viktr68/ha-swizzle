import type en from "../en/ready.ts";
import type { Translated } from "../types.ts";

export default {
  ready: "Alles da",
  readyAt: "Alles da: {bars}",
  fetch: "Zu holen: {list}",
  fetchAt: "{bar}, zu holen: {list}",
  from: "{names} ({bar})",
  fetchFrom: "zu holen aus: {bar}",
  short: { one: "Eine Zutat fehlt: {list}", other: "{count} Zutaten fehlen: {list}" },
  missing: "nicht im Haus",
  missingBuy: "nicht im Haus, zu kaufen: {name}",
  haveIt: "Ist da",
  instead: "stattdessen mit: {name}",
  strength: "Stark oder leicht",
  anyStrength: "Stark und leicht",
  strong: "Stark, ab {percent} %",
  light: "Leicht, unter {percent} %",
  notEnough: "reicht nicht: noch {left}",
  youHave: "Vorhanden",
  keptOut: "Nicht für Drinks",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
