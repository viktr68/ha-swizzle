import type en from "../en/tool.ts";
import type { Translated } from "../types.ts";

export default {
  bar_measure: "Doseur",
  measuring_cup: "Verre doseur",
  citrus_press: "Presse-agrumes",
  muddler: "Pilon",
  shaker: "Shaker",
  mixing_glass: "Verre à mélange",
  blender: "Mixeur",
  pot: "Casserole",
  bowl: "Saladier ou pichet",
  bar_spoon: "Cuillère de bar",
  swizzle_stick: "Bâton à swizzle",
  strainer: "Passoire",
  fine_strainer: "Passoire fine",
  ladle: "Louche",
  ice_crusher: "Broyeur à glace",
  saucer: "Soucoupe ou givreur de verres",
  peeler: "Économe ou canneleur",
  grater: "Râpe fine",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["shaker"];
