import type en from "../en/files.ts";
import type { Translated } from "../types.ts";

export default {
  favourites: { one: "{count} favourite", other: "{count} favourites" },
  peopleHint: "Say who they are here, and their drinks, ratings and favourites follow along.",
} satisfies Translated<typeof en>;
