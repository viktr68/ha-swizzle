// What the panel asks the server for (websocket commands `swizzle/*`, SPEC §3).

export interface Hass {
  locale?: { language?: string };
  language?: string;
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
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
  ingredient_overrides: { id: string; glass?: string }[];
  drink_overrides: { id: string; house_version_id?: string; hidden?: boolean }[];
  settings: { locations: Place[]; units: Measure };
  access: Access;
  wants: Want[];
  /** The names of those who made versions or put something on the list, by user id. */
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
  addVersion: ws<RawVersion, [string, string | null, VersionFields]>("version/add", (drink_id, based_on, values) => ({ ...values, drink_id, based_on })),
  saveVersion: ws<RawVersion, [string, VersionFields]>("version/save", (version_id, values) => ({ ...values, version_id })),
  deleteVersion: ws<null, [string]>("version/delete", (version_id) => ({ version_id })),
  addWant: ws<Want, [{ drink_id?: string; text?: string; note?: string }]>("want/add", (values) => values),
  saveWant: ws<Want, [string, { text?: string; note?: string }]>("want/save", (want_id, values) => ({ ...values, want_id })),
  tickWant: ws<Want, [string, boolean]>("want/tick", (want_id, done) => ({ want_id, done })),
  deleteWant: ws<null, [string]>("want/delete", (want_id) => ({ want_id })),
  saveUnits: ws<null, [Measure]>("settings/save", (units) => ({ units })),
  savePlaces: ws<Place[], [Partial<Place>[]]>("locations/save", (locations) => ({ locations })),
};
