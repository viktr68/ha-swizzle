import type en from "../en/method.ts";
import type { Translated } from "../types.ts";

export default {
  shake: "Skakas",
  stir: "Rörs",
  build: "Görs i glaset",
  blend: "Mixas",
  muddle: "Mosas i glaset",
  swizzle: "Swizzlas",
  throw: "Hälls mellan bägare",
  heat: "Värms i kastrull",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
