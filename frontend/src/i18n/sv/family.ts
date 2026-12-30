import type en from "../en/family.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "Sour",
  stirred_strong: "Rörd och stark",
  highball: "Highball",
  fizz: "Fizz",
  spritz: "Spritz",
  tiki: "Tiki",
  flip: "Flip",
  punch: "Bål",
  frozen: "Frozen",
  creamy: "Krämig och kaffe",
  hot: "Varm",
  shot: "Shot",
  non_alcoholic: "Alkoholfri",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["sour", "highball", "fizz", "spritz", "tiki", "flip", "frozen", "shot"];
