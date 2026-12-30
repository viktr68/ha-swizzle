// The language files. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as backendEn from "../src/i18n/backend/en.ts";
import * as backendSv from "../src/i18n/backend/sv.ts";
import { en } from "../src/i18n/en/index.ts";
import { errorText, pickLanguage, setLanguageCode, t } from "../src/i18n/index.ts";
import { CODES } from "../src/i18n/languages.ts";
import { register } from "../src/i18n/store.ts";
import { TRANSLATED } from "../src/i18n/translated.ts";
import type { Text } from "../src/i18n/types.ts";

type Lang = Record<string, Record<string, Text>>;
const EN: Lang = en;

register("en", { areas: en, exceptions: backendEn.exceptions });
register("sv", { areas: TRANSLATED.sv.areas, exceptions: backendSv.exceptions });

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

for (const [code, { name, areas, same }] of Object.entries(TRANSLATED)) {
  test(`${name} has the same keys as English, with the same placeholders and plural shape`, () => {
    assert.deepEqual(keys(areas).sort(), keys(EN).sort());
    const allowed = new Intl.PluralRules(code).resolvedOptions().pluralCategories;
    for (const key of keys(EN)) {
      const [e, o] = [get(EN, key)!, get(areas, key)!];
      assert.deepEqual(placeholders(o), placeholders(e), key);
      assert.equal(typeof o, typeof e, `${key}: plural in one language only`);
      if (typeof o !== "string") for (const form of Object.keys(o)) assert.ok(allowed.includes(form as Intl.LDMLPluralRule), `${key}: no "${form}" form in ${name}`);
    }
  });

  test(`no ${name} text is left in English, except words that are the same in both`, () => {
    const listed = Object.entries(same).flatMap(([area, ks]) => ks.map((k) => `${area}.${k}`));
    const leftover = keys(areas).filter((key) => JSON.stringify(get(EN, key)) === JSON.stringify(get(areas, key)));
    assert.deepEqual(leftover.sort(), listed.sort());
  });
}

test("an error's placeholders are filled in", () => {
  setLanguageCode("en");
  assert.match(errorText({ translation_domain: "swizzle", translation_key: "import_unknown_ingredient", translation_placeholders: { name: "Yuzu" } }), /Yuzu/);
});

test("the language follows Home Assistant's, falling back to English", () => {
  for (const tag of ["sv", "sv-FI", "sv_SE", "SV"]) assert.equal(pickLanguage(tag), "sv");
  for (const tag of ["en", "en-GB", "de", "xx", "", undefined]) assert.equal(pickLanguage(tag), "en");
  setLanguageCode("sv-SE");
  assert.equal(t("nav.tonight"), "Ikväll");
  setLanguageCode("de");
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
