// How cold things are, and how cold they are best (SPEC §6c).

import type en from "../en/temperature.ts";
import type { Translated } from "../types.ts";

export default {
  right: "Lagom",
  bit_cold: "Lite kall",
  cold: "För kall",
  bit_warm: "Lite varm",
  warm: "För varm",
  best: "Bäst vid {range}.",
  takeOut: "Ta fram den en stund innan du serverar.",
  chill: "Kyl den innan du serverar.",
  freezes: "Den kan frysa här, och en flaska eller burk kan spricka.",
  air: "Uppmätt i luften där den står. Det som nyss ställts in är inte så kallt än.",
  silent: "Sensorn visar inget just nu",
  sensor: "Temperatursensor för {place}",
  noSensor: "Ingen temperatursensor",
  sensorHint: "Välj temperatursensorn i kylen eller frysen, så säger Swizzle hur kallt det är där. Två kylar behöver var sin plats.",
  sensorNone: "Med en temperatursensor i Home Assistant kan Swizzle säga hur kallt det är.",
  sensorGone: "Den här sensorn finns inte längre i Home Assistant.",
  manyBars: "Här står saker från mer än en bar. Är det mer än en kyl, ge var och en sin egen plats.",
  serve: "Hur kall den serveras",
  serveFor: "{name} är bäst vid",
  usual: "Som Swizzle har det: {range}",
  notSaid: "inte känt",
  own: "Något annat",
  from: "Från ({unit})",
  to: "Till ({unit})",
  serveHint: "En smaksak. Det gäller alla flaskor av den här sorten.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
