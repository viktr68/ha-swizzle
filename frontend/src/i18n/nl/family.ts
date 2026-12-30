import type en from "../en/family.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "Sour",
  stirred_strong: "Geroerd en sterk",
  highball: "Highball",
  fizz: "Fizz",
  spritz: "Spritz",
  tiki: "Tiki",
  flip: "Flip",
  punch: "Punch",
  frozen: "Frozen",
  creamy: "Romig en met koffie",
  hot: "Warm",
  shot: "Shot",
  non_alcoholic: "Alcoholvrij",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["sour", "highball", "fizz", "spritz", "tiki", "flip", "punch", "frozen", "shot"];
