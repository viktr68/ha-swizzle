// What the panel asks the server for (websocket commands `swizzle/*`, SPEC §3).

export interface Hass {
  locale?: { language?: string };
  language?: string;
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
  fetchWithAuth?(path: string, init?: RequestInit): Promise<Response>;
  states?: Record<string, { state: string; attributes: Record<string, unknown> }>;
  connection?: {
    subscribeMessage(callback: () => void, msg: Record<string, unknown>): Promise<() => void>;
    addEventListener(type: "ready", callback: () => void): void;
    removeEventListener(type: "ready", callback: () => void): void;
  };
}

/** Who can edit (SPEC §10). The server decides; the panel only hides. */
export interface Access {
  read_only: boolean;
  admin: boolean;
  user_id: string | null;
}

export interface Bar {
  id: string;
  name: string;
  icon: string;
  /** Put away for a while: what is in it counts nowhere. */
  away: boolean;
  notes: string | null;
}

export const STATUSES = ["have", "low", "out"] as const;
export type Status = (typeof STATUSES)[number];

/** What an item holds that the user can change. Dates are YYYY-MM-DD. */
export interface ItemFields {
  /** Null: shared by all bars. */
  bar_id: string | null;
  ingredient_id: string;
  label: string | null;
  producer: string | null;
  vintage: number | null;
  abv: number | null;
  status: Status;
  spares: number;
  /** Null: not counted. */
  count: number | null;
  /** One bottle, and what is left in the open one: both in ml, both only for those who want it (SPEC §6a). */
  size_ml: number | null;
  remaining_ml: number | null;
  /** Grams, as weighed. */
  empty_g: number | null;
  full_g: number | null;
  /** Since when the amount or the count is right. */
  amount_at: string | null;
  bought_on: string | null;
  opened_on: string | null;
  best_before: string | null;
  location: string | null;
  serve: boolean;
  /** Null: what its style is served in. */
  glass: string | null;
  /** The user's own words, when the glass is "other". */
  glass_text: string | null;
  notes: string | null;
}
export interface Item extends ItemFields {
  id: string;
  photo_ids: string[];
}

/** An ingredient as the server keeps it. A built-in one has no name: that is in the language files. */
export interface RawIngredient {
  id: string;
  kind: string;
  name?: string;
  parent_id?: string | null;
  abv?: number | null;
  staple?: boolean;
  /** Well-known names on the bottle: searching for one finds the ingredient. */
  aliases?: string[];
  /** What it is served in; else what is above it says (SPEC §4b). */
  glass?: string | null;
  /** Never shaken: it goes in last. */
  fizzy?: boolean;
  /** Shaken without ice first. */
  foams?: boolean;
  /** What it can be made from, and how: a key to `made.ts` in the language files. */
  from?: string[];
  made?: string;
}

/** One ingredient in a recipe, or one garnish. */
export interface Line {
  ingredient_id: string;
  /** As entered, in `unit`. Null for "top up" and "rinse". */
  amount: number | null;
  unit: string;
  /** muddle, float or rim; null: goes in with the rest. */
  how: string | null;
  optional: boolean;
  /** This very bottle. */
  item_id: string | null;
  note: string | null;
}

/** What a version holds that the user can change. */
export interface VersionFields {
  name: string;
  source: string | null;
  method: string;
  glass: string;
  glass_text: string | null;
  ice: string;
  serves: number;
  lines: Line[];
  garnish: Line[];
  notes: string | null;
}
/** A built-in one's `name` and `source` are keys to the language files. */
export interface RawVersion extends VersionFields {
  id: string;
  drink_id: string;
  based_on: string | null;
  created_at?: string;
  created_by?: string | null;
}

export interface DrinkFields {
  name: string;
  aliases: string[];
  families: string[];
  /** When it is served: "welcome" (SPEC §4). Not a family. */
  occasions: string[];
  riff_of: string | null;
}
export interface RawDrink extends Omit<DrinkFields, "name"> {
  id: string;
  /** Missing on a built-in one: that is in the language files. */
  name?: string | null;
  house_version_id?: string | null;
  photo_ids?: string[];
}

export interface Glass {
  id: string;
  group: "mixed" | "beer" | "wine";
  stand_in: string;
}
/** What a recipe can say, in the order it is shown. */
export interface Lists {
  families: string[];
  occasions: string[];
  methods: string[];
  ice: string[];
  units: string[];
  hows: string[];
  glasses: Glass[];
  /** The glass for a kind, when nothing in the tree says. */
  kind_glass: Record<string, string>;
}

export const MEASURES = ["ml", "cl", "oz"] as const;
/** What the household measures in (SPEC §9). */
export type Measure = (typeof MEASURES)[number];

export interface Place {
  id: string;
  name: string;
}

export const WEIGHTS = ["g", "oz"] as const;
/** What the household weighs in. An ounce here is a weight, not the ounce of a recipe (SPEC §9). */
export type Weight = (typeof WEIGHTS)[number];
export const GLASSES = ["wine", "fortified", "spirit", "beer", "soft"] as const;
export interface Settings {
  locations: Place[];
  units: Measure;
  weights: Weight;
  /** A weight sensor in Home Assistant, by entity id. */
  scale: string | null;
  /** A to-do list in Home Assistant, by entity id (SPEC §8a). */
  shopping_list: string | null;
  /** Whether what runs low is offered for it too. */
  shopping_low: boolean;
  /** How much is in a glass of something served as it is, in ml. */
  glass_ml: Record<(typeof GLASSES)[number], number>;
}

export type Made = Pick<VersionFields, "lines" | "garnish">;
/** What the user can change about a pour. */
export interface PourFields {
  version_id: string | null;
  bar_id: string | null;
  /** A moment in UTC. */
  made_on: string;
  /** How many drinks, or glasses or bottles. */
  servings: number;
  serving: "glass" | "bottle" | null;
  for: string | null;
  notes: string | null;
  /** As it was made, when that isn't as the recipe says. */
  changes: Made | null;
}
/** A drink that was made, or something served as it is (SPEC §4). */
export interface Pour extends PourFields {
  id: string;
  drink_id: string | null;
  item_id: string | null;
  made_by: string | null;
  /** By user id: 0.5 to 5. */
  ratings: Record<string, number>;
  /** What it was poured from. `took`: what was lowered there, where that is kept track of. */
  items_used: { item_id: string; ml: number | null; took: { ml: number | null; count: number | null } | null }[];
  photo_ids: string[];
  /** What it was, once that is deleted. */
  gone: {
    drink?: string;
    version?: string;
    bar?: string;
    ingredient_id?: string;
    label?: string | null;
    producer?: string | null;
    vintage?: number | null;
  } | null;
}
/** What the panel says next to a bottle with a size. `empty_g` is weighed, or worked out from a full one. */
export interface Weighing {
  density: number;
  empty_g: number | null;
}
export type Weighed = "now" | "new" | "empty";

/** Something on the Want to make list: one of the drinks, or a few words. */
export interface Want {
  id: string;
  drink_id: string | null;
  text: string | null;
  note: string | null;
  /** YYYY-MM-DD once made or tried. */
  done_on: string | null;
  created_by?: string | null;
}

// --- What can be made (SPEC §5), as the server worked it out in matching.py ---

/** The best first. "swap" is for later. */
export const STATES = ["ready", "swap", "fetch", "short"] as const;
export type State = (typeof STATES)[number];

/** Something at another bar. No item: a staple that bar is taken to have. */
export interface Fetch {
  ingredient_id: string;
  item_id: string | null;
  bar_id: string;
}
/** What there is to say about a line; null when it is simply there. */
export type LineMatch =
  | { how: "missing"; buy: string }
  /** It is there, but there is less left than the recipe takes. In ml. */
  | { how: "not_enough"; item_id: string; left: number; buy: string }
  | { how: "fetch"; fetch: Fetch[]; made: string | null }
  | { how: "made"; made: string }
  | { how: "other_bottle"; item_id: string | null };

/** One version at one bar. */
export interface Match {
  state: State;
  /** What to buy, by ingredient: as few things as will do. */
  buy: string[];
  fetch: Fetch[];
  lines: (LineMatch | null)[];
  garnish: (LineMatch | null)[];
}
export interface Served {
  group: "beer" | "wine" | "soft" | "other";
  /** Null: a glass of tap water. */
  item_id: string | null;
  state: "ready" | "fetch";
  bar_id: string | null;
}
export interface Matches {
  /** By bar in use. `drinks`: each drink's most ready version there. */
  bars: Record<string, { versions: Record<string, Match>; drinks: Record<string, string>; served: Served[] }>;
  /** Each drink at its best, and where. */
  drinks: Record<string, { state: State; short: number; hidden: boolean; at: { bar_id: string; version_id: string }[] }>;
  /** What one purchase would open up, the best first. `away`: only a bar that is put away has it. */
  buy_next: { ingredient_id: string; versions: string[]; wanted: string[]; away: { item_id: string; bar_id: string }[] }[];
  /** What is used up, and what other bars have of it. No bar: shared. */
  out: { item_id: string; elsewhere: { item_id: string; bar_id: string | null }[] }[];
}

/** Everything the panel shows that the user wrote, and what can be made from it, in one go. */
export interface SwizzleData {
  bars: Bar[];
  items: Item[];
  ingredients: RawIngredient[];
  drinks: RawDrink[];
  versions: RawVersion[];
  /** What the user changed on built-in ones. */
  ingredient_overrides: { id: string; glass?: string; density?: number }[];
  drink_overrides: { id: string; house_version_id?: string; hidden?: boolean; photo_ids?: string[] }[];
  settings: Settings;
  access: Access;
  wants: Want[];
  pours: Pour[];
  /** The viewer's own, by drink id. */
  favourites: string[];
  /** By item id. */
  weighing: Record<string, Weighing>;
  /** The names of those who made versions, put something on the list, or made or rated a drink, by user id. */
  people: Record<string, string>;
  matches: Matches;
}

/** What ships with Swizzle, which only changes with a release. */
export interface Builtin {
  kinds: string[];
  ingredients: RawIngredient[];
  drinks: RawDrink[];
  versions: RawVersion[];
  lists: Lists;
}

/** What can have photos. */
export type PhotosOf = "drink" | "item" | "pour";

const ws =
  <R, A extends unknown[]>(command: string, message: (...args: A) => object) =>
  (hass: Hass, ...args: A) =>
    hass.callWS<R>({ type: `swizzle/${command}`, ...message(...args) });

export const api = {
  data: ws<SwizzleData, []>("data", () => ({})),
  builtin: ws<Builtin, []>("builtin", () => ({})),
  saveBar: ws<Bar, [Partial<Bar>, string?]>("bar/save", (values, bar_id) => ({ ...values, ...(bar_id && { bar_id }) })),
  putAway: ws<Bar, [string, boolean]>("bar/put_away", (bar_id, away) => ({ bar_id, away })),
  deleteBar: ws<null, [string]>("bar/delete", (bar_id) => ({ bar_id })),
  addItem: ws<Item, [Partial<ItemFields>]>("item/save", (values) => values),
  saveItem: ws<Item, [string, Partial<ItemFields>]>("item/save", (item_id, values) => ({ ...values, item_id })),
  setStatus: ws<Item, [string, Status]>("item/status", (item_id, status) => ({ item_id, status })),
  openSpare: ws<Item, [string]>("item/open_spare", (item_id) => ({ item_id })),
  moveItem: ws<Item, [string, string | null, number?]>("item/move", (item_id, bar_id, quantity) => ({ item_id, bar_id, ...(quantity && { quantity }) })),
  deleteItem: ws<null, [string]>("item/delete", (item_id) => ({ item_id })),
  saveIngredient: ws<RawIngredient, [Partial<RawIngredient>, string?]>("ingredient/save", (values, ingredient_id) => ({ ...values, ...(ingredient_id && { ingredient_id }) })),
  deleteIngredient: ws<null, [string]>("ingredient/delete", (ingredient_id) => ({ ingredient_id })),
  setGlass: ws<unknown, [string, string | null]>("ingredient/glass", (ingredient_id, glass) => ({ ingredient_id, glass })),
  addDrink: ws<RawDrink, [DrinkFields, VersionFields]>("drink/add", (values, version) => ({ ...values, version })),
  saveDrink: ws<RawDrink, [string, DrinkFields]>("drink/save", (drink_id, values) => ({ ...values, drink_id })),
  deleteDrink: ws<null, [string]>("drink/delete", (drink_id) => ({ drink_id })),
  hideDrink: ws<unknown, [string, boolean]>("drink/hide", (drink_id, hidden) => ({ drink_id, hidden })),
  setHouse: ws<unknown, [string]>("drink/house", (version_id) => ({ version_id })),
  addVersion: ws<RawVersion, [string, string | null, VersionFields, string?]>("version/add", (drink_id, based_on, values, pour_id) => ({ ...values, drink_id, based_on, ...(pour_id && { pour_id }) })),
  saveVersion: ws<RawVersion, [string, VersionFields]>("version/save", (version_id, values) => ({ ...values, version_id })),
  deleteVersion: ws<null, [string]>("version/delete", (version_id) => ({ version_id })),
  addWant: ws<Want, [{ drink_id?: string; text?: string; note?: string }]>("want/add", (values) => values),
  saveWant: ws<Want, [string, { text?: string; note?: string }]>("want/save", (want_id, values) => ({ ...values, want_id })),
  tickWant: ws<Want, [string, boolean]>("want/tick", (want_id, done) => ({ want_id, done })),
  deleteWant: ws<null, [string]>("want/delete", (want_id) => ({ want_id })),
  setAmount: ws<Item, [string, number]>("item/amount", (item_id, remaining_ml) => ({ item_id, remaining_ml })),
  weigh: ws<Item, [string, number, Weighed]>("item/amount", (item_id, grams, weighed) => ({ item_id, grams, weighed })),
  readScale: ws<{ grams: number }, []>("scale/read", () => ({})),
  setDensity: ws<unknown, [string, number | null]>("ingredient/density", (ingredient_id, density) => ({ ingredient_id, density })),
  logPour: ws<Pour, [{ bar_id: string; version_id?: string; item_id?: string; servings?: number; serving?: string }]>("pour/log", (values) => values),
  savePour: ws<Pour, [string, Partial<PourFields>]>("pour/save", (pour_id, values) => ({ ...values, pour_id })),
  ratePour: ws<Pour, [string, number | null]>("pour/rate", (pour_id, rating) => ({ pour_id, rating })),
  deletePour: ws<null, [string]>("pour/delete", (pour_id) => ({ pour_id })),
  setFavourite: ws<string[], [string, boolean]>("drink/favourite", (drink_id, on) => ({ drink_id, on })),
  setPhotos: ws<null, [PhotosOf, string, string[]]>("photos/set", (of, id_of, photo_ids) => ({ of, id_of, photo_ids })),
  addToList: ws<{ added: string[]; already: string[] }, [{ item_ids?: string[]; ingredient_ids?: string[] }]>("shopping/add", (wanted) => wanted),
  saveSettings: ws<null, [Partial<Omit<Settings, "locations" | "glass_ml">> & { glass_ml?: Partial<Settings["glass_ml"]> }]>("settings/save", (values) => values),
  savePlaces: ws<Place[], [Partial<Place>[]]>("locations/save", (locations) => ({ locations })),
};
