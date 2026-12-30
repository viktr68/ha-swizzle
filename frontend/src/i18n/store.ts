// The texts loaded so far, by language, and the language in use.

import type { Area } from "./types.ts";

export interface Texts {
  areas: Record<string, Area>;
  /** translations/<lang>.json "exceptions". */
  exceptions: Record<string, string>;
  /** data/names/<lang>.json: the built-in ingredients, by id. */
  ingredients?: Record<string, string>;
}

export const store: { language: string; texts: Record<string, Texts> } = { language: "en", texts: {} };

export function register(lang: string, texts: Texts): void {
  store.texts[lang] = texts;
}
