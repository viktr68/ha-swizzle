import type en from "../en/tool.ts";
import type { Translated } from "../types.ts";

export default {
  bar_measure: "Barmaß",
  measuring_cup: "Messbecher",
  citrus_press: "Zitruspresse",
  muddler: "Stößel",
  shaker: "Shaker",
  mixing_glass: "Rührglas",
  blender: "Mixer",
  pot: "Topf",
  bowl: "Schüssel oder Krug",
  bar_spoon: "Barlöffel",
  swizzle_stick: "Swizzle-Stick",
  strainer: "Barsieb",
  fine_strainer: "Feinsieb",
  ladle: "Schöpfkelle",
  ice_crusher: "Eiscrusher",
  saucer: "Untertasse oder Glasrimmer",
  peeler: "Sparschäler oder Kannelier\u00ADmesser",
  grater: "Feine Reibe",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["shaker"];
