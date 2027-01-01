import type en from "../en/tool.ts";
import type { Translated } from "../types.ts";

export default {
  bar_measure: "Misurino",
  measuring_cup: "Caraffa graduata",
  citrus_press: "Spremiagrumi",
  muddler: "Pestello",
  shaker: "Shaker",
  mixing_glass: "Mixing glass",
  blender: "Frullatore",
  pot: "Pentolino",
  bowl: "Ciotola da punch o caraffa",
  bar_spoon: "Bar spoon",
  swizzle_stick: "Swizzle stick",
  strainer: "Strainer",
  fine_strainer: "Colino fine",
  ladle: "Mestolo",
  ice_crusher: "Tritaghiaccio",
  saucer: "Piattino o bordatore per bicchieri",
  peeler: "Pelapatate o rigalimoni",
  grater: "Grattugia fine",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["shaker", "mixing_glass", "bar_spoon", "swizzle_stick", "strainer"];
