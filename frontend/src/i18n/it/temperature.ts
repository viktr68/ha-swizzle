// How cold things are, and how cold they are best (SPEC §6c).

import type en from "../en/temperature.ts";
import type { Translated } from "../types.ts";

export default {
  right: "Al punto giusto",
  bit_cold: "Un po' freddo",
  cold: "Troppo freddo",
  bit_warm: "Un po' caldo",
  warm: "Troppo caldo",
  best: "Ideale a {range}.",
  takeOut: "Tiralo fuori un po' prima di servirlo.",
  chill: "Raffreddalo prima di servirlo.",
  freezes: "Qui può congelare, e una bottiglia o una lattina può scoppiare.",
  air: "Misurato nell'aria dove si trova. Ciò che è stato appena messo dentro non è ancora così freddo.",
  silent: "Il sensore al momento non mostra nulla",
  sensor: "Sensore di temperatura per {place}",
  noSensor: "Nessun sensore di temperatura",
  sensorHint: "Scegli il sensore di temperatura del tuo frigorifero o congelatore e Swizzle ti dice quanto fa freddo lì. Due frigoriferi hanno bisogno di una posizione ciascuno.",
  sensorNone: "Con un sensore di temperatura in Home Assistant, Swizzle può dire quanto sono fredde le cose.",
  sensorGone: "Questo sensore non è più in Home Assistant.",
  manyBars: "Qui ci sono cose di più di un bar. Se si tratta di più di un frigorifero, dai a ciascuno una posizione propria.",
  serve: "A che temperatura servirlo",
  serveFor: "{name}: ideale a",
  usual: "Come indicato da Swizzle: {range}",
  notSaid: "non si sa",
  own: "Altro",
  from: "Da ({unit})",
  to: "A ({unit})",
  serveHint: "È questione di gusti. Vale per ogni bottiglia di questo tipo.",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
