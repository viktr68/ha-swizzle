import type en from "../en/method.ts";
import type { Translated } from "../types.ts";

export default {
  shake: "Geshaket",
  stir: "Geroerd",
  build: "In het glas gemaakt",
  blend: "Geblend",
  muddle: "In het glas gekneusd",
  swizzle: "Geswizzeld",
  throw: "Heen en weer gegoten",
  heat: "In een pan verwarmd",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
