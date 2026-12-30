import type en from "../en/made.ts";
import type { Translated } from "../types.ts";

export default {
  squeeze: "{from} auspressen",
  equal_parts: "selbst machen: {from} zu gleichen Teilen",
  two_to_one: "selbst machen: zwei Teile {a}, ein Teil {b}",
  blend: "{from} fein pürieren",
  separate: "{from} trennen und das Eiweiß nehmen",
  spoon: "ein Teelöffel {from} tut es auch",
  other: "selbst machen aus: {from}",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
