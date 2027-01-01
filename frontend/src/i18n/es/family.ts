import type en from "../en/family.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "Sour",
  stirred_strong: "Refrescado y fuerte",
  highball: "Highball",
  fizz: "Fizz",
  spritz: "Spritz",
  tiki: "Tiki",
  flip: "Flip",
  punch: "Ponche",
  frozen: "Frozen",
  creamy: "Cremoso y con café",
  hot: "Caliente",
  shot: "Shot",
  non_alcoholic: "Sin alcohol",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = ["sour", "highball", "fizz", "spritz", "tiki", "flip", "frozen", "shot"];
