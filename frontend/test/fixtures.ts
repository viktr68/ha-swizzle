// What the server would send: the built-in files as they are, and a household's own data.

import { readFileSync } from "node:fs";
import type { Builtin, RawDrink, RawVersion, SwizzleData } from "../src/api.ts";
import * as backendEn from "../src/i18n/backend/en.ts";
import * as backendSv from "../src/i18n/backend/sv.ts";
import { en } from "../src/i18n/en/index.ts";
import { register } from "../src/i18n/store.ts";
import { sv } from "../src/i18n/sv/index.ts";

register("en", { areas: en, ...backendEn });
register("sv", { areas: sv, ...backendSv });

const read = (name: string) => JSON.parse(readFileSync(new URL(`../../custom_components/swizzle/data/${name}.json`, import.meta.url), "utf8"));

const LINE = { amount: null, unit: "ml", how: null, optional: false, item_id: null, note: null };
const drinks: RawDrink[] = [];
const versions: RawVersion[] = [];
// As catalog.py fills in what recipes.json leaves out.
for (const { versions: own, ...drink } of read("recipes")) {
  drinks.push({ aliases: [], occasions: [], riff_of: null, ...drink });
  for (const version of own) {
    const lines = (some: object[]) => some.map((line) => ({ ...LINE, ...line }));
    versions.push({ based_on: null, glass_text: null, serves: 1, notes: null, ...version, drink_id: drink.id, lines: lines(version.lines), garnish: lines(version.garnish) });
  }
}
export const builtin: Builtin = { kinds: Object.keys(en.kind), ingredients: read("ingredients"), drinks, versions, lists: read("lists") };

export const dataWith = (own: Partial<SwizzleData>): SwizzleData => ({
  bars: [],
  items: [],
  ingredients: [],
  drinks: [],
  versions: [],
  ingredient_overrides: [],
  drink_overrides: [],
  version_overrides: [],
  settings: { locations: [{ id: "shelf", name: "Shelf" }, { id: "fridge", name: "Fridge" }], units: "ml", weights: "g", scale: null, shopping_list: null, shopping_low: false, glass_ml: { wine: 150, fortified: 75, spirit: 40, beer: 330, soft: 250 } },
  access: { read_only: false, admin: true, user_id: "me" },
  wants: [],
  people: {},
  pours: [],
  menus: [],
  evenings: [],
  favourites: [],
  weighing: {},
  fresh: {},
  matches: { bars: {}, drinks: {}, buy_next: [], out: [] },
  ...own,
});
