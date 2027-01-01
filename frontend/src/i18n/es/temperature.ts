// How cold things are, and how cold they are best (SPEC §6c).

import type en from "../en/temperature.ts";
import type { Translated } from "../types.ts";

export default {
  right: "En su punto",
  bit_cold: "Un poco frío",
  cold: "Demasiado frío",
  bit_warm: "Un poco caliente",
  warm: "Demasiado caliente",
  best: "Mejor a {range}.",
  takeOut: "Sácalo un rato antes de servirlo.",
  chill: "Enfríalo antes de servirlo.",
  freezes: "Aquí se puede congelar, y una botella o lata puede reventar.",
  air: "Medido en el aire donde está. Lo que se acaba de meter aún no está tan frío.",
  silent: "El sensor no muestra nada ahora mismo",
  sensor: "Sensor de temperatura de {place}",
  noSensor: "Sin sensor de temperatura",
  sensorHint: "Elige el sensor de temperatura de tu refrigerador o congelador y Swizzle te dice a qué temperatura están las cosas allí. Dos refrigeradores necesitan un lugar cada uno.",
  sensorNone: "Con un sensor de temperatura en Home Assistant, Swizzle puede decir a qué temperatura están las cosas.",
  sensorGone: "Este sensor ya no está en Home Assistant.",
  manyBars: "Aquí hay cosas de más de un bar. Si es más de un refrigerador, dale a cada uno su propio lugar.",
  serve: "A qué temperatura servirlo",
  serveFor: "{name}: mejor a",
  usual: "Según Swizzle: {range}",
  notSaid: "no se sabe",
  own: "Otra",
  from: "Desde ({unit})",
  to: "Hasta ({unit})",
  serveHint: "Es cuestión de gustos. Vale para todas las botellas de este tipo.",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
