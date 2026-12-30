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
}

export interface Place {
  id: string;
  name: string;
}

/** Everything the panel shows that the user wrote, in one go. */
export interface SwizzleData {
  bars: Bar[];
  items: Item[];
  ingredients: RawIngredient[];
  settings: { locations: Place[] };
  access: Access;
}

/** The built-in ingredients, which only change with a release. */
export interface Builtin {
  kinds: string[];
  ingredients: RawIngredient[];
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
  savePlaces: ws<Place[], [Partial<Place>[]]>("locations/save", (locations) => ({ locations })),
};
