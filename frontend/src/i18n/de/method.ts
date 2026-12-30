import type en from "../en/method.ts";
import type { Translated } from "../types.ts";

export default {
  shake: "Geschüttelt",
  stir: "Gerührt",
  build: "Im Glas gebaut",
  blend: "Im Mixer",
  muddle: "Im Glas angedrückt",
  swizzle: "Geswizzelt",
  throw: "Geworfen",
  heat: "Im Topf erhitzt",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
