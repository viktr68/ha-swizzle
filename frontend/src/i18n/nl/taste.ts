import type en from "../en/taste.ts";
import type { Translated } from "../types.ts";

export default {
  sour: "zuur",
  sweet: "zoet",
  bitter: "bitter",
  herbal: "kruidig",
  fruity: "fruitig",
  spicy: "pittig",
  smoky: "rokerig",
  creamy: "romig",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["bitter"];
