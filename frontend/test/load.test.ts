// Fetching a language when a user needs it. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { CODES } from "../src/i18n/languages.ts";
import { Loader } from "../src/i18n/load.ts";
import { register, store, type Texts } from "../src/i18n/store.ts";
import { TRANSLATED } from "../src/i18n/translated.ts";
import { t as typed } from "../src/i18n/index.ts";

// Made-up texts, so these tests don't change with the real ones.
const t = typed as (key: string) => string;
const texts = (save: string): Texts => ({ areas: { common: { save } }, exceptions: {} });
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** Waits for something to have happened, however busy the machine is. */
const until = async (done: () => boolean) => {
  for (let i = 0; i < 500 && !done(); i++) await sleep(10);
};
const fresh = () => {
  for (const lang of Object.keys(store.texts)) delete store.texts[lang];
  register("en", { areas: { common: { save: "Save", cancel: "Cancel" } }, exceptions: {} });
  store.language = "en";
};
const quiet = (run: () => Promise<void>) => async () => {
  const warn = console.warn;
  console.warn = () => undefined;
  try {
    await run();
  } finally {
    console.warn = warn;
  }
};

test("English needs no file; another language is fetched once, and drawn after it arrives", async () => {
  fresh();
  const asked: string[] = [];
  const loader = new Loader(async (lang) => (asked.push(lang), await sleep(5), texts("Spara")));
  assert.equal(loader.use("en"), undefined);
  assert.deepEqual(asked, []);
  const first = loader.use("sv");
  assert.ok(first);
  assert.equal(loader.use("sv"), first, "everyone waits for the same fetch");
  assert.equal(t("common.save"), "Save");
  await first;
  assert.equal(t("common.save"), "Spara");
  assert.equal(t("common.cancel"), "Cancel", "a key the language lacks is English");
  assert.equal(loader.use("sv"), undefined);
  assert.deepEqual(asked, ["sv"]);
});

test("switching while a file is on the way ends in the language asked for last", async () => {
  fresh();
  const loader = new Loader(async (lang) => (await sleep(lang === "sv" ? 20 : 2), texts(lang)));
  const sv = loader.use("sv");
  const de = loader.use("de");
  await Promise.all([sv, de]);
  assert.equal(store.language, "de");
  loader.use("en");
  assert.equal(t("common.save"), "Save");
});

test("a failed fetch draws in English, is tried again by itself, and redraws once it works", quiet(async () => {
  fresh();
  const attempts: number[] = [];
  let redrawn = 0;
  const loader = new Loader(async (_lang, attempt) => {
    attempts.push(attempt);
    if (attempt < 3) throw new Error("offline");
    return texts("Spara");
  }, 1000, 20, () => redrawn++);
  await loader.use("sv");
  assert.equal(t("common.save"), "Save");
  assert.equal(loader.use("sv"), undefined, "later drawing doesn't wait");
  assert.deepEqual(attempts, [1], "not again at once");
  await until(() => redrawn > 0);
  assert.deepEqual(attempts, [1, 2, 3]);
  assert.equal(t("common.save"), "Spara");
  assert.equal(redrawn, 1);
}));

test("after a failed fetch, someone who has switched language is left alone", quiet(async () => {
  fresh();
  let tries = 0;
  const loader = new Loader(async () => {
    if (++tries === 1) throw new Error("offline");
    return texts("Spara");
  }, 1000, 300, () => assert.fail("nothing to redraw"));
  await loader.use("sv");
  loader.use("en");
  await sleep(400);
  assert.equal(tries, 1);
  assert.equal(store.language, "en");
}));

test("a slow file: draw in English, then change over by itself once it is here", async () => {
  fresh();
  let redrawn = 0;
  const loader = new Loader(async () => (await sleep(40), texts("Spara")), 5, 1000, () => redrawn++);
  await loader.use("sv");
  assert.equal(t("common.save"), "Save");
  assert.equal(loader.use("sv"), undefined);
  await until(() => redrawn > 0);
  assert.equal(t("common.save"), "Spara");
  assert.equal(redrawn, 1);
});

const dist = new URL("../../custom_components/swizzle/frontend/", import.meta.url);

test("every language has its built file, whole, and the panel holds its hash", async () => {
  assert.deepEqual(readdirSync(new URL("languages/", dist)).sort(), CODES.map((c) => `panel-${c}.js`).sort());
  const panel = readFileSync(new URL("swizzle-panel.js", dist), "utf8");
  for (const lang of CODES) {
    const file = new URL(`languages/panel-${lang}.js`, dist);
    const built = ((await import(file.href)) as { default: Texts }).default;
    assert.deepEqual(built.areas, TRANSLATED[lang].areas);
    const hash = createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 12);
    assert.ok(panel.includes(hash), `the panel asks for panel-${lang}.js by its hash`);
  }
});

test("the panel holds no language but English", () => {
  const panel = readFileSync(new URL("swizzle-panel.js", dist), "utf8");
  for (const [lang, { areas }] of Object.entries(TRANSLATED)) {
    for (const text of Object.values(areas.access ?? {})) assert.ok(!panel.includes(text as string), `the panel has ${lang}: ${text}`);
  }
});
