import type en from "../en/occasion.ts";
import type { Translated } from "../types.ts";

export default {
  welcome: "Cócteles de bienvenida",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
