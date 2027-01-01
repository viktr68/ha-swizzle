import type en from "../en/tool.ts";
import type { Translated } from "../types.ts";

export default {
  bar_measure: "Barmått",
  measuring_cup: "Litermått",
  citrus_press: "Citruspress",
  muddler: "Muddlare",
  shaker: "Shaker",
  mixing_glass: "Rörglas",
  blender: "Mixer",
  pot: "Kastrull",
  bowl: "Bålskål eller kanna",
  bar_spoon: "Barsked",
  swizzle_stick: "Swizzlepinne",
  strainer: "Sil",
  fine_strainer: "Finsil",
  ladle: "Slev",
  ice_crusher: "Iskross",
  saucer: "Assiett eller glasrimmer",
  peeler: "Potatisskalare eller zestjärn",
  grater: "Fint rivjärn",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["shaker"];
