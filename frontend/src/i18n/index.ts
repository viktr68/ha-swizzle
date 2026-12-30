// The panel's translation layer.
//
//   t("nav.drinks")                    -> "Drinks"
//   t("area.key", { count: 3 })        -> a plural form picked by count, "{count}" filled in
//
// Keys are "<area>.<key>": the area is a file in en/ and sv/. A key missing in the current language
// falls back to English. Call setLanguage(hass) when hass changes. The panel registers English first
// thing (panel.ts) and fetches the user's language when it is another one (load.ts).

import type { en } from "./en/index.ts";
import { CODES } from "./languages.ts";
import type { Loader } from "./load.ts";
import { store } from "./store.ts";
import type { Text } from "./types.ts";

type En = typeof en;
/** Every key the English files have, e.g. "nav.drinks". */
export type Key = { [A in keyof En]: `${A & string}.${keyof En[A] & string}` }[keyof En];
export type Params = Record<string, string | number | null | undefined>;

const known = (lower: string): string | undefined => CODES.find((code) => code.toLowerCase() === lower);
/** The Swizzle language for a HA language tag: exact, else its base ("sv-FI" -> "sv"), else English. */
export function pickLanguage(tag: string | null | undefined): string {
  const lower = (tag || "en").toLowerCase().replace("_", "-");
  return known(lower) ?? known(lower.split("-")[0]) ?? "en";
}

let loader: Loader | undefined;
/** Where the panel gets the languages it doesn't hold. Without it (the tests) they must be registered. */
export function loadWith(l: Loader): void {
  loader = l;
}

/**
 * Follow Home Assistant's language for this user. Returns a promise while that language's file is on
 * the way; an element waits for it before drawing (`scheduleUpdate`), so no English flashes by.
 */
export function setLanguage(hass: { locale?: { language?: string }; language?: string } | undefined): Promise<void> | undefined {
  return hass ? setLanguageCode(hass.locale?.language || hass.language) : undefined;
}

export function setLanguageCode(tag: string | null | undefined): Promise<void> | undefined {
  const lang = pickLanguage(tag);
  if (loader) return loader.use(lang);
  store.language = lang;
  return undefined;
}

function find(lang: string, key: string): Text | undefined {
  const dot = key.indexOf(".");
  return store.texts[lang]?.areas[key.slice(0, dot)]?.[key.slice(dot + 1)];
}

function fill(text: string, params?: Params): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name];
    return value == null ? whole : String(value);
  });
}

/** The text for a key in the current language, with {placeholders} filled from params. */
export function t(key: Key, params?: Params): string {
  let lang = store.language;
  let text = find(lang, key);
  if (text === undefined) text = find((lang = "en"), key);
  if (text === undefined) return key;
  if (typeof text !== "string") {
    text = text[new Intl.PluralRules(lang).select(Number(params?.count ?? 0))] ?? text.other;
  }
  return fill(text, params);
}

/** A built-in ingredient's name in the current language, else in English. */
export function builtinName(id: string, lang = store.language): string {
  return store.texts[lang]?.ingredients?.[id] ?? store.texts.en?.ingredients?.[id] ?? id;
}

/** What one of a built-in ingredient is called: "Lemon", where the bar says "Lemons". */
export function oneName(id: string): string {
  return store.texts[store.language]?.names?.one[id] ?? builtinName(id);
}

/** Whether a built-in ingredient's name keeps its capital inside a sentence: "Campari", but "gin". */
export const keepsCapital = (id: string): boolean => (store.texts[store.language] ?? store.texts.en)?.names?.capital.includes(id) ?? false;

/** The name of a built-in drink, version, source or glass in the current language, else in English. */
export function nameOf(part: "drinks" | "versions" | "sources" | "glasses", id: string, lang = store.language): string {
  return store.texts[lang]?.names?.[part][id] ?? store.texts.en?.names?.[part][id] ?? id;
}

/** The language in use, for sorting and for writing dates and numbers. */
export const language = (): string => store.language;

/** A thrown error's text: one of Swizzle's own in the current language, else its message. */
export function errorText(err: unknown): string {
  if (err && typeof err === "object") {
    const e = err as { translation_domain?: string; translation_key?: string; translation_placeholders?: Params | null; message?: unknown };
    if (e.translation_domain === "swizzle" && e.translation_key) {
      const text = store.texts[store.language]?.exceptions[e.translation_key] ?? store.texts.en?.exceptions[e.translation_key];
      if (text) return fill(text, e.translation_placeholders ?? undefined);
    }
    if ("message" in e) return String(e.message);
  }
  return String(err);
}
