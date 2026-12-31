// How cold things are, and how cold they are best (SPEC §6c).

import type en from "../en/temperature.ts";
import type { Translated } from "../types.ts";

export default {
  right: "Genau richtig",
  bit_cold: "Etwas zu kalt",
  cold: "Zu kalt",
  bit_warm: "Etwas zu warm",
  warm: "Zu warm",
  best: "Am besten bei {range}.",
  takeOut: "Nimm es eine Weile vor dem Servieren heraus.",
  chill: "Kühle es vor dem Servieren.",
  freezes: "Hier kann es gefrieren, und eine Flasche oder Dose kann platzen.",
  air: "Gemessen in der Luft, wo es steht. Was gerade erst hineingestellt wurde, ist noch nicht so kalt.",
  silent: "Der Sensor zeigt gerade nichts an",
  sensor: "Temperatursensor für {place}",
  noSensor: "Kein Temperatursensor",
  sensorHint: "Wähle den Temperatursensor in deinem Kühl- oder Gefrierschrank, und Swizzle sagt, wie kalt es dort ist. Zwei Kühlschränke brauchen je einen eigenen Platz.",
  sensorNone: "Mit einem Temperatursensor in Home Assistant kann Swizzle sagen, wie kalt es ist.",
  sensorGone: "Diesen Sensor gibt es in Home Assistant nicht mehr.",
  manyBars: "Hier stehen Sachen aus mehr als einer Bar. Wenn das mehr als ein Kühlschrank ist, gib jedem einen eigenen Platz.",
  serve: "Wie kalt servieren",
  serveFor: "{name} schmeckt am besten bei",
  usual: "Wie in Swizzle: {range}",
  notSaid: "nicht bekannt",
  own: "Etwas anderes",
  from: "Von ({unit})",
  to: "Bis ({unit})",
  serveHint: "Geschmackssache. Es gilt für jede Flasche dieser Sorte.",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
