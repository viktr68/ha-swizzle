import type en from "../en/made.ts";
import type { Translated } from "../types.ts";

export default {
  squeeze: "pressa {from}",
  equal_parts: "gör den: lika delar {from}",
  two_to_one: "gör den: två delar {a} och en del {b}",
  blend: "mixa {from} slätt",
  separate: "ta vitan från {from}",
  spoon: "en tesked {from} går lika bra",
  other: "gör den av {from}",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
