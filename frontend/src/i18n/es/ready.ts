import type en from "../en/ready.ts";
import type { Translated } from "../types.ts";

export default {
  ready: "Listo",
  readyAt: "Listo en: {bars}",
  fetch: "Traer {list}",
  fetchAt: "{bar}: traer {list}",
  from: "{names} ({bar})",
  fetchFrom: "traer de: {bar}",
  short: { one: "Falta una cosa: {list}", other: "Faltan {count} cosas: {list}" },
  missing: "no hay en casa",
  missingBuy: "no hay en casa: compra {name}",
  haveIt: "Lo tengo",
  instead: "con {name} en su lugar",
  strength: "Fuerte o ligero",
  anyStrength: "Fuertes y ligeros",
  strong: "Fuertes, desde {percent} %",
  light: "Ligeros, menos de {percent} %",
  notEnough: "no alcanza: quedan {left}",
  youHave: "Tienes",
  keptOut: "No se usa en cócteles",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
