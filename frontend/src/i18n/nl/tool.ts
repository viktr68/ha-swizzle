import type en from "../en/tool.ts";
import type { Translated } from "../types.ts";

export default {
  bar_measure: "Barmaatje",
  measuring_cup: "Maatbeker",
  citrus_press: "Citruspers",
  muddler: "Stamper",
  shaker: "Shaker",
  mixing_glass: "Mengglas",
  blender: "Blender",
  pot: "Pan",
  bowl: "Kom of kan",
  bar_spoon: "Barlepel",
  swizzle_stick: "Swizzlestick",
  strainer: "Barzeef",
  fine_strainer: "Fijne zeef",
  ladle: "Soeplepel",
  ice_crusher: "IJscrusher",
  saucer: "Schoteltje of glasrimmer",
  peeler: "Dunschiller of canneleermes",
  grater: "Fijne rasp",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["shaker", "blender"];
