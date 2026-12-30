import type en from "../en/how.ts";
import type { Translated } from "../types.ts";

export default {
  none: "Gaat bij de rest",
  muddle: "Gekneusd",
  float: "Als laagje bovenop",
  rim: "Op de rand van het glas",
  drop: "Erin laten vallen, in een shotglas",
  beside: "Naast het drankje geserveerd",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
