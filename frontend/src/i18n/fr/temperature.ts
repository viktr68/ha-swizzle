// How cold things are, and how cold they are best (SPEC §6c).

import type en from "../en/temperature.ts";
import type { Translated } from "../types.ts";

export default {
  right: "Juste bien",
  bit_cold: "Un peu froid",
  cold: "Trop froid",
  bit_warm: "Un peu chaud",
  warm: "Trop chaud",
  best: "Idéal à {range}.",
  takeOut: "À sortir un moment avant de servir.",
  chill: "À rafraîchir avant de servir.",
  freezes: "Risque de geler ici : une bouteille ou une canette peut éclater.",
  air: "Mesuré dans l'air, là où c'est rangé. Ce qui vient d'y être mis n'est pas encore aussi froid.",
  silent: "Le capteur n'affiche rien pour le moment",
  sensor: "Capteur de température pour {place}",
  noSensor: "Aucun capteur de température",
  sensorHint: "Choisissez le capteur de température de votre réfrigérateur ou congélateur, et Swizzle vous dit s'il y fait assez froid. Deux réfrigérateurs ont besoin chacun de leur lieu.",
  sensorNone: "Avec un capteur de température dans Home Assistant, Swizzle peut dire à quel point c'est froid.",
  sensorGone: "Ce capteur n'est plus dans Home Assistant.",
  manyBars: "Des produits de plus d'un bar se trouvent ici. S'il s'agit de plus d'un réfrigérateur, donnez à chacun son propre lieu.",
  serve: "Température de service",
  serveFor: "{name}, idéal à",
  usual: "Selon Swizzle : {range}",
  notSaid: "inconnue",
  own: "Autre chose",
  from: "De ({unit})",
  to: "À ({unit})",
  serveHint: "Une affaire de goût. Cela vaut pour toutes les bouteilles de ce type.",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
