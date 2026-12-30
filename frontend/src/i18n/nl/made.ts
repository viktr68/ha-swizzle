import type en from "../en/made.ts";
import type { Translated } from "../types.ts";

export default {
  squeeze: "pers {from} uit",
  equal_parts: "maak het zelf: gelijke delen {from}",
  two_to_one: "maak het zelf: twee delen {a} op één deel {b}",
  blend: "blend {from} tot het glad is",
  separate: "neem het wit van {from}",
  spoon: "een theelepel {from} kan ook",
  other: "maak het van {from}",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
