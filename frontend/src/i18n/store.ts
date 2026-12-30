// The texts loaded so far, by language, and the language in use.

import type { Area } from "./types.ts";

export interface Texts {
  areas: Record<string, Area>;
  /** translations/<lang>.json "exceptions". */
  exceptions: Record<string, string>;
  /** data/names/<lang>.json: the built-in ingredients, by id. */
  ingredients?: Record<string, string>;
  names?: Names;
}

/** The rest of data/names/<lang>.json, each by id. */
export interface Names {
  /** An ingredient's name for one of it, where the usual name is a plural: "Lemon" for "Lemons". */
  one: Record<string, string>;
  /** Ingredients whose name keeps its capital inside a sentence. */
  capital: string[];
  drinks: Record<string, string>;
  versions: Record<string, string>;
  sources: Record<string, string>;
  glasses: Record<string, string>;
}

export const store: { language: string; texts: Record<string, Texts> } = { language: "en", texts: {} };

export function register(lang: string, texts: Texts): void {
  store.texts[lang] = texts;
}
