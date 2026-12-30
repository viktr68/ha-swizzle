import type en from "../en/family.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "Sour",
  stirred_strong: "Remué et fort",
  highball: "Highball",
  fizz: "Fizz",
  spritz: "Spritz",
  tiki: "Tiki",
  flip: "Flip",
  punch: "Punch",
  frozen: "Frozen",
  creamy: "Crémeux et café",
  hot: "Chaud",
  shot: "Shot",
  non_alcoholic: "Sans alcool",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["sour", "highball", "fizz", "spritz", "tiki", "flip", "punch", "frozen", "shot"];
