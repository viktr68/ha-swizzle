import type en from "../en/ice.ts";
import type { Translated } from "../types.ts";

export default {
  none: "Sans glace dans le verre",
  cubes: "Glaçons",
  one_large: "Un gros glaçon",
  crushed: "Glace pilée",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
