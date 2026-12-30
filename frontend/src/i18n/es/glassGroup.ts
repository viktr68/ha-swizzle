import type en from "../en/glassGroup.ts";
import type { Translated } from "../types.ts";

export default {
  mixed: "Cócteles y destilados",
  beer: "Cerveza",
  wine: "Vino",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
