import type en from "../en/family.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "Sour",
  stirred_strong: "Gerührt und stark",
  highball: "Highball",
  fizz: "Fizz",
  spritz: "Spritz",
  tiki: "Tiki",
  flip: "Flip",
  punch: "Punch",
  frozen: "Frozen",
  creamy: "Cremig und Kaffee",
  hot: "Heiß",
  shot: "Shot",
  non_alcoholic: "Alkoholfrei",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["sour", "highball", "fizz", "spritz", "tiki", "flip", "punch", "frozen", "shot"];
