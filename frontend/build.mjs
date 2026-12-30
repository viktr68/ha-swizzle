// Builds what Home Assistant serves: the panel and the dashboard cards, each with English inside, and
// languages/panel-<code>.js for every other language, which both fetch, only for users of that language.
// `--watch` rebuilds them as their source changes; restart it after changing a language file.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build, context } from "esbuild";
import { CODES } from "./src/i18n/languages.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const outdir = fileURLToPath(new URL("../custom_components/swizzle/frontend/", import.meta.url));
const watch = process.argv.includes("--watch");
const options = { bundle: true, format: "esm", target: "es2022", minify: !watch, logLevel: "info" };

/** A language file's source: its default export is the texts (store.ts, `Texts`). */
const source = (lang) => `
  import { ${lang} as areas } from "./src/i18n/${lang}/index.ts";
  import { exceptions, ingredients, names } from "./src/i18n/backend/${lang}.ts";
  export default { areas, exceptions, ingredients, names };`;

const hashes = {};
await Promise.all(
  CODES.map(async (lang) => {
    const name = `panel-${lang}`;
    const outfile = `${outdir}languages/${name}.js`;
    await build({
      ...options,
      stdin: { contents: source(lang), resolveDir: here, sourcefile: `${name}.ts`, loader: "ts" },
      outfile,
    });
    hashes[name] = createHash("sha256").update(readFileSync(outfile)).digest("hex").slice(0, 12);
  }),
);
// A language that was removed leaves no file behind.
for (const file of readdirSync(`${outdir}languages`)) if (!(file.replace(/\.js$/, "") in hashes)) rmSync(`${outdir}languages/${file}`);

// The pictures of the glasses lie beside the bundles. By their hash a browser knows a new one from the one it kept.
const pictures = {};
for (const file of readdirSync(`${outdir}glasses/small`).sort()) {
  const hash = createHash("sha256");
  for (const one of [file, `small/${file}`]) hash.update(readFileSync(`${outdir}glasses/${one}`));
  pictures[file.replace(/\.webp$/, "")] = hash.digest("hex").slice(0, 8);
}

const bundles = {
  ...options,
  entryPoints: [`${here}src/swizzle-panel.ts`, `${here}src/swizzle-card.ts`],
  outdir,
  // In a fixed order, so the same source always builds the same bundle.
  define: { __LANGUAGE_FILES__: JSON.stringify(Object.fromEntries(Object.entries(hashes).sort())), __GLASS_FILES__: JSON.stringify(pictures) },
};
if (watch) await (await context(bundles)).watch();
else await build(bundles);
