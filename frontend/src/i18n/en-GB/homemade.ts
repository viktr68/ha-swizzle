import type en from "../en/homemade.ts";
import type { Translated } from "../types.ts";

export default {
  do_roast: "Roast {list} at 175 °C (350 °F) for {count} minutes, let cool and grind coarsely.",
  do_grate: "Grate the zest of {list}, only the coloured part. Then squeeze them.",
} satisfies Translated<typeof en>;
