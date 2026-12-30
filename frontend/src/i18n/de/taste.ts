import type en from "../en/taste.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "sauer",
  sweet: "süß",
  bitter: "bitter",
  herbal: "kräuterig",
  fruity: "fruchtig",
  spicy: "würzig",
  smoky: "rauchig",
  creamy: "cremig",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["bitter"];
