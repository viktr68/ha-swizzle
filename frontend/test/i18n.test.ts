// The language files. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BACKEND } from "../src/i18n/all.ts";
import { en } from "../src/i18n/en/index.ts";
import { builtinName, errorText, keepsCapital, oneName, pickLanguage, setLanguageCode, t } from "../src/i18n/index.ts";
import { CODES } from "../src/i18n/languages.ts";
import { TRANSLATED } from "../src/i18n/translated.ts";
import type { Text } from "../src/i18n/types.ts";

type Lang = Record<string, Record<string, Text>>;
const EN: Lang = en;

const placeholders = (text: Text): string[] => {
  const all = typeof text === "string" ? [text] : Object.values(text);
  return [...new Set(all.flatMap((s) => [...(s ?? "").matchAll(/\{(\w+)\}/g)].map((m) => m[1])))].sort();
};
const keys = (lang: Lang) => Object.entries(lang).flatMap(([area, texts]) => Object.keys(texts).map((k) => `${area}.${k}`));
const get = (lang: Lang, key: string): Text | undefined => {
  const dot = key.indexOf(".");
  return lang[key.slice(0, dot)]?.[key.slice(dot + 1)];
};

test("every language code has its texts", () => {
  assert.deepEqual(Object.keys(TRANSLATED).sort(), [...CODES].sort());
});

for (const [code, { name, areas, same, partial }] of Object.entries(TRANSLATED)) {
  test(`${name} has English's keys, with the same placeholders and plural shape`, () => {
    if (!partial) assert.deepEqual(keys(areas).sort(), keys(EN).sort());
    const allowed = new Intl.PluralRules(code).resolvedOptions().pluralCategories;
    for (const key of keys(areas)) {
      const [e, o] = [get(EN, key)!, get(areas, key)!];
      assert.ok(e, `${key}: not in English`);
      assert.deepEqual(placeholders(o), placeholders(e), key);
      assert.equal(typeof o, typeof e, `${key}: plural in one language only`);
      if (typeof o !== "string") for (const form of Object.keys(o)) assert.ok(allowed.includes(form as Intl.LDMLPluralRule), `${key}: no "${form}" form in ${name}`);
    }
  });

  test(`no ${name} text is left in English, except words that are the same in both`, () => {
    const listed = Object.entries(same).flatMap(([area, ks]) => ks.map((k) => `${area}.${k}`));
    const leftover = keys(areas).filter((key) => JSON.stringify(get(EN, key)) === JSON.stringify(get(areas, key)));
    assert.deepEqual(leftover.sort(), listed.sort());
    if (partial) assert.ok(keys(areas).length && !listed.length, "a partial language leaves such a text out");
  });
}

const flat = (value: unknown): string[] => (typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(flat) : []);
/** Everything that is said in a language: the panel's texts, the server's errors and the names. */
const said = (code: string): string[] => flat([code === "en" ? EN : TRANSLATED[code].areas, BACKEND[code]]);

test("a percent is written the language's way, and never alone on the next line", () => {
  for (const code of ["en", ...CODES]) {
    // English, Dutch and Italian have no space; the others one that doesn't break.
    const wrong = /\s/.test((0.5).toLocaleString(code, { style: "percent" })) ? /[\d}]( ?)%/ : /[\d}]\s%/;
    assert.deepEqual(said(code).filter((text) => wrong.test(text)), [], code);
  }
});

test("the measuring tool is a bar measure in every language", () => {
  for (const code of ["en", ...CODES]) assert.deepEqual(said(code).filter((text) => /jigger/i.test(text)), [], code);
});

// US spellings that must not reach a user of UK English, and the other way round. A Greyhound is a name.
const US = /color|flavor|favorite|\bgray|\baging|\bcenter|\bcatalog\b|\b(milli|centi)?meters?\b|\bliters?\b|\btoward\b|\bdialog\b|canceled|labeled|\w(iz|yz)(e|ed|es|ing|ation)\b/i;
const UK = /colour|flavour|favourite|\bgrey(?!hound)|\bageing|\bcentre|\bcatalogue\b|\b(milli|centi)?metres?\b|\blitres?\b|\btowards\b|\bdialogue\b|cancelled|labelled/i;

test("each English has its own spelling", () => {
  const uk = TRANSLATED["en-GB"].areas;
  const words = (text: Text) => flat(text).join(" ").replace(/\{\w+\}|\b(sizes?|sized)\b/gi, "");
  assert.deepEqual(keys(EN).filter((key) => US.test(words(get(uk, key) ?? get(EN, key)!))), []);
  assert.deepEqual(flat(BACKEND.en).filter((text) => US.test(words(text))), []);
  assert.deepEqual(said("en").filter((text) => UK.test(text)), []);
});

test("UK English is its own texts over the English ones", () => {
  setLanguageCode("en-GB");
  assert.equal(t("drinks.favourite"), "Favourite");
  assert.equal(t("files.favourites", { count: 1 }), "1 favourite");
  assert.equal(t("drinks.versions", { count: 1 }), "1 version");
  assert.equal(t("nav.tonight"), "Tonight");
  assert.equal(builtinName("campari"), "Campari");
  assert.equal(oneName("lime"), "Lime");
  assert.ok(keepsCapital("campari") && !keepsCapital("gin"));
  setLanguageCode("en");
  assert.equal(t("drinks.favourite"), "Favorite");
});

test("French elides before a vowel, and only there", () => {
  setLanguageCode("fr");
  const slice = (name: string) => t("unitOf.slice", { count: 1, n: "1", name });
  assert.match(slice("orange"), / d'orange$/);
  assert.match(slice("ananas"), / d'ananas$/);
  assert.match(slice("citron"), / de citron$/);
  setLanguageCode("en");
});

test("an error's placeholders are filled in", () => {
  setLanguageCode("en");
  assert.match(errorText({ translation_domain: "swizzle", translation_key: "import_unknown_ingredient", translation_placeholders: { name: "Yuzu" } }), /Yuzu/);
});

test("the language follows Home Assistant's, falling back to English", () => {
  for (const tag of ["sv", "sv-FI", "sv_SE", "SV"]) assert.equal(pickLanguage(tag), "sv");
  for (const tag of ["es", "es-419", "es_MX"]) assert.equal(pickLanguage(tag), "es");
  for (const tag of ["en-GB", "en-gb", "en_GB"]) assert.equal(pickLanguage(tag), "en-GB");
  for (const tag of ["en", "en-AU", "en-US", "xx", "", undefined]) assert.equal(pickLanguage(tag), "en");
  setLanguageCode("sv-SE");
  assert.equal(t("nav.tonight"), "Ikväll");
  setLanguageCode("pl");
  assert.equal(t("nav.tonight"), "Tonight");
});

test("Swizzle's own errors are in the user's language; others show their message", () => {
  const error = { translation_domain: "swizzle", translation_key: "not_loaded", message: "Swizzle is not loaded" };
  setLanguageCode("sv");
  assert.equal(errorText(error), "Swizzle är inte inläst");
  setLanguageCode("en");
  assert.equal(errorText(error), "Swizzle is not loaded");
  assert.equal(errorText({ message: "Unauthorized" }), "Unauthorized");
  assert.equal(errorText("boom"), "boom");
});
