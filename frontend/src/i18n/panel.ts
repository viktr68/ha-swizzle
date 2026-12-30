// The panel's texts: English is in the bundle, other languages are fetched. Import first.

import { exceptions, ingredients } from "./backend/en.ts";
import { en } from "./en/index.ts";
import { loadWith } from "./index.ts";
import { fetchLanguage, Loader } from "./load.ts";
import { register } from "./store.ts";

register("en", { areas: en, exceptions, ingredients });
loadWith(new Loader(fetchLanguage));
