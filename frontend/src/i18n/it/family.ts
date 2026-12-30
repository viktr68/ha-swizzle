import type en from "../en/family.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "Sour",
  stirred_strong: "Mescolato e forte",
  highball: "Highball",
  fizz: "Fizz",
  spritz: "Spritz",
  tiki: "Tiki",
  flip: "Flip",
  punch: "Punch",
  frozen: "Frozen",
  creamy: "Cremoso e al caffè",
  hot: "Caldo",
  shot: "Shot",
  non_alcoholic: "Analcolico",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = ["sour", "highball", "fizz", "spritz", "tiki", "flip", "punch", "frozen", "shot"];
