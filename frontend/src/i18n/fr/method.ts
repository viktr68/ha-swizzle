import type en from "../en/method.ts";
import type { Translated } from "../types.ts";

export default {
  shake: "Au shaker",
  stir: "Au verre à mélange",
  build: "Directement au verre",
  blend: "Au mixeur",
  muddle: "Pilé au verre",
  swizzle: "Au swizzle",
  throw: "D'un shaker à l'autre",
  heat: "À la casserole",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
