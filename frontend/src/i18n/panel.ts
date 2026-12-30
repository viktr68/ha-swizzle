// The texts of the panel and the cards: English is in the bundle, other languages are fetched. Import first.

import { exceptions, ingredients, names } from "./backend/en.ts";
import { en } from "./en/index.ts";
import { loadWith } from "./index.ts";
import { fetchLanguage, Loader } from "./load.ts";
import { register } from "./store.ts";

register("en", { areas: en, exceptions, ingredients, names });
loadWith(new Loader(fetchLanguage));
