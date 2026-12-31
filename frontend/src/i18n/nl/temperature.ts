// How cold things are, and how cold they are best (SPEC §6c).

import type en from "../en/temperature.ts";
import type { Translated } from "../types.ts";

export default {
  right: "Precies goed",
  bit_cold: "Een beetje koud",
  cold: "Te koud",
  bit_warm: "Een beetje warm",
  warm: "Te warm",
  best: "Het lekkerst bij {range}.",
  takeOut: "Haal het er een tijdje voor het serveren uit.",
  chill: "Koel het voor het serveren.",
  freezes: "Het kan hier bevriezen, en een fles of blikje kan barsten.",
  air: "Gemeten in de lucht waar het staat. Wat er net in is gezet, is nog niet zo koud.",
  silent: "De sensor geeft nu niets aan",
  sensor: "Temperatuursensor voor {place}",
  noSensor: "Geen temperatuursensor",
  sensorHint: "Kies de temperatuursensor in je koelkast of vriezer, en Swizzle zegt hoe koud het daar is. Twee koelkasten hebben elk een eigen plek nodig.",
  sensorNone: "Met een temperatuursensor in Home Assistant kan Swizzle zeggen hoe koud het is.",
  sensorGone: "Deze sensor is niet meer in Home Assistant.",
  manyBars: "Hier staan dingen van meer dan één bar. Is dat meer dan één koelkast, geef elk dan een eigen plek.",
  serve: "Hoe koud serveren",
  serveFor: "{name} is het lekkerst bij",
  usual: "Zoals Swizzle het heeft: {range}",
  notSaid: "niet bekend",
  own: "Iets anders",
  from: "Van ({unit})",
  to: "Tot ({unit})",
  serveHint: "Een kwestie van smaak. Het geldt voor elke fles van deze soort.",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
