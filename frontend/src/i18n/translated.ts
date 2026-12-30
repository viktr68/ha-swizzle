// Every language besides English, with the keys each leaves the same as English on purpose, for the
// tests. Not in any bundle.

import { sv, same as svSame } from "./sv/index.ts";
import type { Area } from "./types.ts";

export interface Translation {
  /** The language's name in English, for test messages. */
  name: string;
  areas: Record<string, Area>;
  same: Record<string, string[]>;
}

export const TRANSLATED: Record<string, Translation> = {
  sv: { name: "Swedish", areas: sv, same: svSame },
};
