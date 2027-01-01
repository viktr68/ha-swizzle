import type en from "../en/make.ts";
import type { Translated } from "../types.ts";

export default {
  heat: "Heat {list} gently in a pan until it steams. Do not let it boil.",
  steep: "Take the pan off the heat and let it stand for a while, then strain.",
} satisfies Translated<typeof en>;
