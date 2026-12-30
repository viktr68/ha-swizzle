// Every language at once, for the tests. Not in any bundle: those fetch a language when it is used (load.ts).

import * as de from "./backend/de.ts";
import * as es from "./backend/es.ts";
import * as fr from "./backend/fr.ts";
import * as it from "./backend/it.ts";
import * as nl from "./backend/nl.ts";
import * as sv from "./backend/sv.ts";
import * as enBackend from "./backend/en.ts";
import * as enGB from "./backend/en-GB.ts";
import { en } from "./en/index.ts";
import { register, type Texts } from "./store.ts";
import { TRANSLATED } from "./translated.ts";

export const BACKEND: Record<string, Omit<Texts, "areas">> = { en: enBackend, sv, es, de, fr, nl, it, "en-GB": enGB };

for (const [lang, texts] of Object.entries(BACKEND)) register(lang, { areas: lang === "en" ? en : TRANSLATED[lang].areas, ...texts });
