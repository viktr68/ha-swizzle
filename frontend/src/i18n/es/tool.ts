import type en from "../en/tool.ts";
import type { Translated } from "../types.ts";

export default {
  bar_measure: "Medidor",
  measuring_cup: "Jarra medidora",
  citrus_press: "Exprimidor",
  muddler: "Macerador",
  shaker: "Coctelera",
  mixing_glass: "Vaso mezclador",
  blender: "Licuadora",
  pot: "Olla",
  bowl: "Ponchera o jarra",
  bar_spoon: "Cuchara de bar",
  swizzle_stick: "Agitador",
  strainer: "Colador",
  fine_strainer: "Colador fino",
  ladle: "Cucharón",
  ice_crusher: "Picadora de hielo",
  saucer: "Platillo o escarchador de copas",
  peeler: "Pelador o acanalador",
  grater: "Rallador fino",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
