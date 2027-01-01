// What the panel asks the server for (websocket commands `swizzle/*`, SPEC §3).

export interface Hass {
  locale?: { language?: string };
  language?: string;
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
  fetchWithAuth(path: string, init?: RequestInit): Promise<Response>;
  /** Where Home Assistant was opened, for a link that somebody else can follow. */
  auth?: { data?: { hassUrl?: string } };
  config?: { internal_url?: string | null; external_url?: string | null; components?: string[]; time_zone?: string; unit_system?: { temperature?: string } };
  states?: Record<string, { state: string; attributes: Record<string, unknown> }>;
  connection?: {
    subscribeMessage<T = unknown>(callback: (event: T) => void, msg: Record<string, unknown>): Promise<() => void>;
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
  /** Left out of Use these first, until it is bought or opened again (SPEC §7c). */
  not_first: boolean;
  /** What is in it was made at home, until it is bought again (SPEC §6d). */
  homemade: boolean;
  /** Left out of everything guests look at (SPEC §7b). */
  off_menu: boolean;
  /** Kept out of drinks: no recipe counts it or suggests it (SPEC §5). Always served as it is. */
  unmixed: boolean;
  /** How it is served as it is (ways.ts). Null: as is usual for its style. */
  ways: string[] | null;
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
/** From and to, in °C. */
export type Range = [number, number];

/** A step of a built-in homemade recipe: a key to `homemade.do_…` in the language files, with what goes in. */
export interface HomemadeStep {
  do: string;
  with?: string[];
  count?: number;
}
export interface HomemadeLine {
  ingredient_id: string;
  amount: number;
  unit: string;
}
export interface Homemade {
  lines: HomemadeLine[];
  makes_ml: number;
  /** How many days it keeps when made at home; 0: it just keeps; null: as the ingredient does. */
  fresh_days: number | null;
  /** The household's own are text. */
  steps: (HomemadeStep | string)[];
}
/** Made today: how much, and the bottle it goes in; none: a new one at the bar. */
export interface HomemadeMake {
  ingredient_id: string;
  bar_id: string | null;
  ml: number;
  times: number;
  item_id?: string;
}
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
  /** Whether it starts out served as it is; else as what is above it, or its kind (SPEC §4a). */
  serve?: boolean | null;
  /** How it can be served as it is; else as what is above it (SPEC §4a). Only built in. */
  ways?: string[];
  /** Counts only for a line that asks for it (SPEC §5). */
  flavoured?: boolean;
  /** How many days it keeps; 0: it just keeps. Else as what is above it, or its kind (SPEC §6b). */
  fresh_days?: number | null;
  /** How cold it is best served; else as what is above it (SPEC §6c). */
  serve_c?: Range | null;
  /** What may stand in for it, the first choice first (SPEC §5). */
  substitutes?: string[];
  /** What it can be made from, and how: a key to `made.ts` in the language files. */
  from?: string[];
  made?: string;
  /** How it is made at home, a bottle at a time (SPEC §6d). */
  homemade?: Homemade | null;
  /** What it tastes of, each 0 to 3; else as what is above it (SPEC §7c). */
  tastes?: Partial<Record<string, number>>;
  /** The picture it shares with others like it; else that of what is above it (SPEC §4c). */
  picture?: string;
  /** Only on the user's own. */
  photo_ids?: string[];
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
  /** Missing on a built-in one: those are in `version_overrides`. */
  photo_ids?: string[];
  created_at?: string;
  created_by?: string | null;
}

export interface DrinkFields {
  name: string;
  aliases: string[];
  families: string[];
  /** When it is served: "welcome", "brunch"… (SPEC §4). Not a family. */
  occasions: string[];
  /** The countries it is from, by code (SPEC §4). */
  origins: string[];
  riff_of: string | null;
}
export interface RawDrink extends Omit<DrinkFields, "name"> {
  id: string;
  /** Missing on a built-in one: that is in the language files. */
  name?: string | null;
  house_version_id?: string | null;
  /** On a built-in one: the drink whose studio picture it has, when that isn't its own (SPEC §4d). */
  picture?: string;
  photo_ids?: string[];
  off_menu?: boolean;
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
  /** The countries of each part of the world, both by code (SPEC §4). */
  countries: Record<string, string[]>;
  methods: string[];
  ice: string[];
  units: string[];
  hows: string[];
  glasses: Glass[];
  /** The glass for a kind, when nothing in the tree says. */
  kind_glass: Record<string, string>;
  /** How many days a kind keeps, for those that don't just keep. */
  kind_fresh_days: Record<string, number>;
}

export const MEASURES = ["ml", "cl", "oz"] as const;
/** What the household measures in (SPEC §9). */
export type Measure = (typeof MEASURES)[number];

export interface Place {
  id: string;
  name: string;
  /** The temperature sensor in Home Assistant that says how cold it is there, by entity id (SPEC §6c). */
  sensor: string | null;
}

export const WEIGHTS = ["g", "oz"] as const;
/** What the household weighs in. An ounce here is a weight, not the ounce of a recipe (SPEC §9). */
export type Weight = (typeof WEIGHTS)[number];
export const GLASSES = ["wine", "fortified", "spirit", "beer", "soft"] as const;
/** A phone with the Home Assistant app, of somebody who can edit. */
export interface OrderPhone {
  id: string;
  name: string;
  /** Whether Home Assistant can send it a notification. */
  reachable: boolean;
}
export interface Settings {
  locations: Place[];
  units: Measure;
  weights: Weight;
  /** A weight sensor in Home Assistant, by entity id. */
  scale: string | null;
  /** A to-do list in Home Assistant, by entity id (SPEC §8a). */
  shopping_list: string | null;
  /** The phones that are told of each order, by the id Home Assistant has for the app on them (SPEC §8d). */
  order_phones: string[];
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
  /** The evening it was made in (SPEC §7c). */
  evening_id: string | null;
  /** The bottle it was poured from (SPEC §7d). */
  batch_id: string | null;
  /** What it was, once that is deleted. `batch`: what was added to a drink from a bottle that is thrown away. */
  gone: {
    drink?: string;
    version?: string;
    bar?: string;
    batch?: Line[];
    ingredient_id?: string;
    label?: string | null;
    producer?: string | null;
    vintage?: number | null;
  } | null;
}
/** How a drink is served from a batch: cold as it is, over ice, or shaken or stirred with ice as usual. */
export type ServedHow = "straight" | "ice" | "usual";
/** A drink mixed ahead by the bottle, and what is left of it (SPEC §7d). It has the recipe as it was. */
export interface Batch {
  id: string;
  version_id: string | null;
  drink_id: string | null;
  /** Null: shared by all bars. */
  bar_id: string | null;
  location: string | null;
  /** YYYY-MM-DD */
  made_on: string;
  drinks: number;
  left: number;
  size_ml: number | null;
  /** One drink from the bottle, water included. */
  ml: number;
  served: ServedHow;
  /** As a part of the rest. */
  water: number;
  lines: Line[];
  garnish: Line[];
  /** Which of the lines are in the bottle. */
  put: number[];
  serves: number;
  method: string;
  ice: string;
  /** The bottles it was made from. */
  items_used: Pour["items_used"];
  notes: string | null;
  gone: { drink?: string; version?: string } | null;
}
export interface BatchMake {
  version_id: string;
  bar_id: string;
  drinks: number;
  served: ServedHow;
  water: number;
  by_hand: number[];
  size_ml: number | null;
  location: string | null;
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

/** Something on a menu: it has one of these (SPEC §4, Menu). The ingredient is tap water. */
export interface MenuEntry {
  version_id: string | null;
  item_id: string | null;
  ingredient_id: string | null;
}
export interface MenuFields {
  /** The bar it is for, where things start with it; null: any bar. */
  bar_id: string | null;
  name: string;
  entries: MenuEntry[];
  /** Guests are shown only what can be made now. */
  only_makeable: boolean;
  notes: string | null;
}
export interface Menu extends MenuFields {
  id: string;
}

/** The household's own group of drinks, in its own order (SPEC §4, Collection). */
export interface CollectionFields {
  name: string;
  note: string | null;
  drink_ids: string[];
}
export interface Collection extends CollectionFields {
  id: string;
}

/** An evening with guests (SPEC §7c). Which pours are in it, the server works out. */
export interface EveningFields {
  /** Null: its date will do. */
  name: string | null;
  bar_id: string | null;
  menu_id: string | null;
  /** Moments in UTC. */
  started_at: string;
  ended_at: string | null;
  notes: string | null;
}
export interface Evening extends EveningFields {
  id: string;
  photo_ids: string[];
  /** What only the host serves, and isn't on its menu. */
  serves: MenuEntry[];
  created_by: string | null;
  /** What its bar and its menu were called, once those are deleted. */
  gone: { bar?: string; menu?: string } | null;
}

/** Something that will be served. `ingredient_id` can also be a kind of beer, wine or soft drink. */
export interface PlanEntry extends MenuEntry {
  /** Null: one for each guest. */
  count: number | null;
  /** Guests see it, and may ask for it. Else only the host serves it. */
  on_menu: boolean;
}
/** An evening that is prepared and hasn't begun (SPEC §7e). */
export interface PlanFields {
  name: string | null;
  bar_id: string | null;
  /** A moment in UTC. */
  starts_at: string;
  guests: number;
  entries: PlanEntry[];
  notes: string | null;
}
export interface Plan extends PlanFields {
  id: string;
  /** What its bar was called, once that is deleted. */
  gone: { bar?: string } | null;
}

/** One of the glasses in a blind taste test: a version, or something served as it is. `gone`: what it was, once that is deleted. */
export interface BlindNumber {
  version_id: string | null;
  drink_id: string | null;
  item_id: string | null;
  gone: { drink?: string; version?: string; label?: string; ingredient_id?: string } | null;
}
export type Scores = (number | null)[];
export interface BlindGuest {
  id: string;
  name: string | null;
  scores: Scores;
  /** They scored it on the guest page, on their own phone. */
  phone: boolean;
}
/** A blind taste test (SPEC §7c), as far as the viewer may know it (blinds.py). */
export interface BlindTest {
  id: string;
  name: string | null;
  /** Where it is held: the guest page there has it. Null: that bar is gone. */
  bar_id: string | null;
  created_by: string;
  created_at: string;
  revealed_at: string | null;
  count: number;
  /** How many have scored. */
  scored: number;
  /** The viewer's own. */
  yours: Scores | null;
  /** #1 first. Until the reveal only for whoever set it up. */
  numbers: BlindNumber[] | null;
  /** By user, from the reveal on. */
  scores: Record<string, Scores> | null;
  /** Until the reveal only those that were written down, and only for whoever set it up. */
  guests: BlindGuest[];
}

/** Something a guest asked for on the guest page (SPEC §7b). */
export interface Order {
  id: string;
  version_id: string | null;
  item_id: string | null;
  /** Tap water. */
  ingredient_id: string | null;
  bar_id: string;
  name: string | null;
  at: string;
}

/** What so many drinks take of one ingredient (SPEC §7e): in ml, and by unit what isn't measured in it. */
export interface Need {
  ingredient_id: string;
  item_id: string | null;
  ml: number | null;
  units: Record<string, number>;
  optional: boolean;
  state: LineMatch | null;
  /** What it is taken from is past its best by that day. */
  past: boolean;
}
/** One thing to buy, as a shop sells it. */
export interface Buy {
  ingredient_id: string;
  /** That very bottle or beer. */
  item_id: string | null;
  /** How many bottles, cans or fruit; of `size_ml` when that is known. */
  count: number | null;
  size_ml: number | null;
  /** For what has no such size. */
  ml: number | null;
  grams: number | null;
  units: Record<string, number>;
  /** What there is of it already. */
  left_ml: number | null;
  left_count: number | null;
  optional: boolean;
  /** It is at home, and may well be enough. */
  maybe: boolean;
  /** What it is for. */
  versions: string[];
}
/** Everything that so many drinks take together, worked out for a bar as it is now. */
export interface Needs {
  needs: Need[];
  buy: Buy[];
  /** Poured from what is mixed already. */
  bottled: { batch_id: string; version_id: string; servings: number }[];
  /** What can be mixed by the bottle. */
  ahead: { version_id: string; servings: number }[];
  /** What is made from something else: syrups, juice. */
  make: { ingredient_id: string; ml: number }[];
  ice_g: number | null;
}

// --- What can be made (SPEC §5), as the server worked it out in matching.py ---

/** The best first. */
export const STATES = ["ready", "swap", "fetch", "short"] as const;
export type State = (typeof STATES)[number];

/** Something at another bar. No item: a staple that bar is taken to have. */
export interface Fetch {
  ingredient_id: string;
  item_id: string | null;
  bar_id: string;
}
/** What there is to say about a line; null when it is simply there. `past`: the items in it that are past their best. */
export type LineMatch = { past?: string[] } & (
  | { how: "missing"; buy: string }
  /** It is there, but there is less left than the recipe takes. In ml. */
  | { how: "not_enough"; item_id: string; left: number | null; buy: string }
  | { how: "fetch"; fetch: Fetch[]; made: string | null }
  | { how: "made"; made: string }
  | { how: "other_bottle"; item_id: string | null }
  /** Another ingredient stands in, as the user allowed. */
  | { how: "swap"; use: string; item_id: string | null; made: string | null; fetch: Fetch[] }
  /** Nothing but that it is past its best. */
  | { how: "there" }
);

/** One ingredient standing in for another. */
export interface Swap {
  for: string;
  use: string;
}
/** Something to use up at a bar, and what to make with it, the best first (SPEC §7c). */
export interface UseFirst {
  item_id: string;
  drinks: { drink_id: string; version_id: string; state: State }[];
}

/** One version at one bar. */
export interface Match {
  state: State;
  /** What to buy, by ingredient: as few things as will do. */
  buy: string[];
  fetch: Fetch[];
  /** What stands in for what. */
  swaps: Swap[];
  /** The items in it that are past their best. */
  past: string[];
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
/** A batch that can be served now, the oldest first (SPEC §7d). */
export interface Bottled {
  batch_id: string;
  drink_id: string;
  version_id: string;
}
export interface Matches {
  /** By bar in use. `drinks`: each drink's most ready version there. */
  bars: Record<string, { versions: Record<string, Match>; drinks: Record<string, string>; served: Served[]; first: UseFirst[]; batches: Record<string, Match>; bottled: Bottled[] }>;
  /** Each drink at its best, and where. */
  drinks: Record<string, { state: State; short: number; hidden: boolean; at: { bar_id: string; version_id: string }[] }>;
  /** What one purchase would open up, the best first. `away`: only a bar that is put away has it. */
  buy_next: { ingredient_id: string; versions: string[]; wanted: string[]; away: { item_id: string; bar_id: string }[] }[];
  /** What is used up, and what other bars have of it. No bar: shared. */
  out: { item_id: string; elsewhere: { item_id: string; bar_id: string | null }[] }[];
  /** How long each batch with something left keeps. Whether one can be served is in its bar's own `batches`. */
  batches: Record<string, { until: string | null; state: "past" | "close" | null }>;
}

/** What there is to say about how long an item keeps (SPEC §6b). */
export interface Fresh {
  /** Its window. Null: only its best-before date counts. */
  days: number | null;
  from: "opened" | "bought";
  /** Its last good day and what says so, when that is known. */
  until: string | null;
  why: "opened" | "bought" | "best_before" | null;
  state: "past" | "close" | null;
}

/** Everything the panel shows that the user wrote, and what can be made from it, in one go. */
/** What one of Home Assistant's own tags is on (SPEC §7c). */
export type TargetKind = "bar" | "place" | "item";
export interface TagLink {
  kind: TargetKind;
  id: string;
  /** Whether the phone that scans it is told, so that it can open the page. */
  notify: boolean;
}

// --- Stats (SPEC §7c), as stats.py answers ---------------------------------

export const PERIODS = ["12m", "year", "all"] as const;
export type Period = (typeof PERIODS)[number];
/** A drink by its id, or by the name it had when it was deleted. */
export interface DrinkRef {
  drink_id: string | null;
  name: string | null;
}
/** The average, and from how many pours. */
export interface Rated {
  stars: number;
  pours: number;
}
export interface TasteOf {
  pours: number;
  /** 0 to 3 for each taste. */
  tastes: Record<string, number>;
}
export interface Stats {
  period: Period;
  from: string | null;
  /** The years there is a look back at, the latest first. */
  years: number[];
  made: number;
  drinks: number;
  families: { family: string | null; pours: number }[];
  spirits: { ingredient_id: string | null; pours: number }[];
  most_made: (DrinkRef & { pours: number })[];
  best: (DrinkRef & Rated)[];
  best_served: ({ ingredient_id: string; label: string | null; producer: string | null; vintage: number | null } & Rated)[];
  /** With the day each was made first. */
  new: { count: number; drinks: (DrinkRef & { on: string })[] };
  won: (DrinkRef & { versions: ({ version_id: string | null; name: string | null } & Rated)[] })[];
  blind_tests: string[];
  taste: { pours: number; needed: number; average: number | null; high: TasteOf | null; rest: TasteOf | null };
}
export type Year = { year: number; years: number[] } & (
  | { there: false; /** It isn't over, or hasn't begun. */ waits: boolean }
  | {
      there: true;
      new: Stats["new"];
      best: Stats["best"];
      most_made: DrinkRef | null;
      favourites: string[];
      versions: string[];
      evenings: string[];
      photos: string[];
    }
);

/** Something that was ticked off on the shopping list (SPEC §8a). One of the three says what about it. */
export interface Bought {
  id: string;
  /** It is back in the bar, and that can be undone. */
  item_id: string | null;
  /** One of these was bought, and somebody has to say which. */
  which: string[];
  /** This was bought, and there is no item for it. */
  ingredient_id: string | null;
}

export interface SwizzleData {
  bars: Bar[];
  items: Item[];
  ingredients: RawIngredient[];
  drinks: RawDrink[];
  versions: RawVersion[];
  /** What the user changed on built-in ones. */
  ingredient_overrides: { id: string; glass?: string; density?: number; fresh_days?: number; substitutes?: string[]; serve_c?: Range; homemade?: Homemade }[];
  drink_overrides: { id: string; house_version_id?: string; hidden?: boolean; photo_ids?: string[]; off_menu?: boolean; occasions?: string[]; origins?: string[] }[];
  version_overrides: { id: string; photo_ids?: string[] }[];
  settings: Settings;
  access: Access;
  wants: Want[];
  pours: Pour[];
  batches: Batch[];
  menus: Menu[];
  collections: Collection[];
  evenings: Evening[];
  plans: Plan[];
  blind_tests: BlindTest[];
  /** The viewer's own, by the id of a version. */
  favourites: string[];
  /** By the id of the tag. */
  tag_links: Record<string, TagLink>;
  /** The latest first. */
  bought: Bought[];
  /** By item id. */
  weighing: Record<string, Weighing>;
  /** By item id; those with nothing to say are left out. */
  fresh: Record<string, Fresh>;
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

/** Somebody in Home Assistant. */
export interface Person {
  id: string;
  name: string;
}

/** What a file is (SPEC §11a), once the server has looked at it. */
export const SORTS = ["bars", "items", "ingredients", "changes", "drinks", "versions", "pours", "batches", "wants", "menus", "collections", "evenings", "blind_tests"] as const;
type Told = Record<(typeof SORTS)[number], { count: number; names: string[] }>;
interface LookAt {
  /** What to import it by, for a quarter of an hour. */
  token: string;
  exported_at: string | null;
  app_version: string | null;
}
export interface BackupLook extends LookAt {
  kind: "backup";
  /** There is nothing here yet, so all of it is put back. */
  empty: boolean;
  new: Told;
  here: Told;
  differs: Told;
  places: string[];
  favourites: number;
  /** The settings that differ, by key. */
  settings: string[];
  /** The names of those who become read-only. */
  read_only: string[];
  photos: { new: number; missing: number };
  /** Those in the file who aren't users here, and those who are. */
  people: Person[];
  users: Person[];
}
export interface RecipeLook extends LookAt {
  kind: "recipe";
  drink: string;
  /** Null: the drink is new here. */
  drink_id: string | null;
  new_drink: boolean;
  /** There is another drink by that name. */
  same_name: boolean;
  versions: { name: string; new: boolean }[];
  ingredients: string[];
  source: string | null;
  notes: string | null;
  rating: { average: number; count: number } | null;
}
export type Look = BackupLook | RecipeLook;
/** It is written, or something changed here since the look, which is then shown again. */
export type Imported = { done: { photos_missing?: number; drink_id?: string; version_id?: string } } | { again: Look };

/** What can have photos. */
export type PhotosOf = "drink" | "version" | "item" | "ingredient" | "pour" | "evening";

const ws =
  <R, A extends unknown[]>(command: string, message: (...args: A) => object) =>
  (hass: Hass, ...args: A) =>
    hass.callWS<R>({ type: `swizzle/${command}`, ...message(...args) });

export const api = {
  data: ws<SwizzleData, []>("data", () => ({})),
  builtin: ws<Builtin, []>("builtin", () => ({})),
  stats: ws<Stats, [Period]>("stats", (period) => ({ period })),
  year: ws<Year, [number]>("year", (year) => ({ year })),
  linkTag: ws<TagLink, [string, TagLink]>("tag/link", (tag_id, { kind, id, notify }) => ({ tag_id, kind, target_id: id, notify })),
  unlinkTag: ws<null, [string]>("tag/unlink", (tag_id) => ({ tag_id })),
  saveBar: ws<Bar, [Partial<Bar>, string?]>("bar/save", (values, bar_id) => ({ ...values, ...(bar_id && { bar_id }) })),
  putAway: ws<Bar, [string, boolean]>("bar/put_away", (bar_id, away) => ({ bar_id, away })),
  deleteBar: ws<null, [string]>("bar/delete", (bar_id) => ({ bar_id })),
  addItem: ws<Item, [Partial<ItemFields>]>("item/save", (values) => values),
  saveItem: ws<Item, [string, Partial<ItemFields>]>("item/save", (item_id, values) => ({ ...values, item_id })),
  setStatus: ws<Item, [string, Status]>("item/status", (item_id, status) => ({ item_id, status })),
  /** Bought again: beside a measured bottle with some left, the new one is a spare. */
  buyItem: ws<Item, [string]>("item/bought", (item_id) => ({ item_id })),
  /** One tap: opened today, or bought today, whichever its days are counted from. */
  begin: ws<Item, [string]>("item/begin", (item_id) => ({ item_id })),
  openSpare: ws<Item, [string]>("item/open_spare", (item_id) => ({ item_id })),
  moveItem: ws<Item, [string, string | null, number?]>("item/move", (item_id, bar_id, quantity) => ({ item_id, bar_id, ...(quantity && { quantity }) })),
  deleteItem: ws<null, [string]>("item/delete", (item_id) => ({ item_id })),
  saveIngredient: ws<RawIngredient, [Partial<RawIngredient>, string?]>("ingredient/save", (values, ingredient_id) => ({ ...values, ...(ingredient_id && { ingredient_id }) })),
  deleteIngredient: ws<null, [string]>("ingredient/delete", (ingredient_id) => ({ ingredient_id })),
  setGlass: ws<unknown, [string, string | null]>("ingredient/glass", (ingredient_id, glass) => ({ ingredient_id, glass })),
  /** Null: as Swizzle has it, or not at all. */
  saveHomemade: ws<unknown, [string, Homemade | null]>("homemade/save", (ingredient_id, recipe) => ({ ingredient_id, recipe })),
  /** `undo` can be used for a while. */
  makeHomemade: ws<{ item: Item; undo: string }, [HomemadeMake]>("homemade/make", (values) => values),
  undoHomemade: ws<null, [string]>("homemade/undo", (undo) => ({ undo })),
  setFresh: ws<unknown, [string, number | null]>("ingredient/fresh", (ingredient_id, days) => ({ ingredient_id, days })),
  setServing: ws<unknown, [string, Range | null]>("ingredient/serving", (ingredient_id, serve_c) => ({ ingredient_id, serve_c })),
  setSwaps: ws<unknown, [string, string[]]>("ingredient/swaps", (ingredient_id, substitutes) => ({ ingredient_id, substitutes })),
  addDrink: ws<RawDrink, [DrinkFields, VersionFields]>("drink/add", (values, version) => ({ ...values, version })),
  saveDrink: ws<RawDrink, [string, DrinkFields]>("drink/save", (drink_id, values) => ({ ...values, drink_id })),
  deleteDrink: ws<null, [string]>("drink/delete", (drink_id) => ({ drink_id })),
  hideDrink: ws<unknown, [string, boolean]>("drink/hide", (drink_id, hidden) => ({ drink_id, hidden })),
  setOrigins: ws<unknown, [string, string[]]>("drink/origins", (drink_id, origins) => ({ drink_id, origins })),
  setOccasions: ws<unknown, [string, string[]]>("drink/occasions", (drink_id, occasions) => ({ drink_id, occasions })),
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
  logPour: ws<Pour, [{ bar_id: string; version_id?: string; item_id?: string; batch_id?: string; servings?: number; serving?: string }]>("pour/log", (values) => values),
  savePour: ws<Pour, [string, Partial<PourFields>]>("pour/save", (pour_id, values) => ({ ...values, pour_id })),
  ratePour: ws<Pour, [string, number | null]>("pour/rate", (pour_id, rating) => ({ pour_id, rating })),
  deletePour: ws<null, [string]>("pour/delete", (pour_id) => ({ pour_id })),
  /** Whether a drink is left out of everything guests look at. */
  setOffMenu: ws<unknown, [string, boolean]>("drink/off_menu", (drink_id, off) => ({ drink_id, off })),
  saveMenu: ws<Menu, [Partial<MenuFields>, string?]>("menu/save", (values, menu_id) => ({ ...values, ...(menu_id && { menu_id }) })),
  deleteMenu: ws<null, [string]>("menu/delete", (menu_id) => ({ menu_id })),
  /** What so many drinks take at a bar. Nothing is kept. */
  planMenu: ws<Needs, [string, { version_id: string; servings: number }[]]>("menu/plan", (bar_id, drinks) => ({ bar_id, drinks })),
  savePlan: ws<Plan, [Partial<PlanFields>, string?]>("plan/save", (values, plan_id) => ({ ...values, ...(plan_id && { plan_id }) })),
  planNeeds: ws<Needs, [string]>("plan/needs", (plan_id) => ({ plan_id })),
  /** It begins now. `menu_name`: what to call its menu when it has no name. */
  startPlan: ws<Evening, [string, string]>("plan/start", (plan_id, menu_name) => ({ plan_id, menu_name })),
  deletePlan: ws<null, [string]>("plan/delete", (plan_id) => ({ plan_id })),
  makeBatch: ws<Batch, [BatchMake]>("batch/make", (values) => values),
  saveBatch: ws<Batch, [string, Partial<Pick<Batch, "left" | "bar_id" | "location" | "notes">>]>("batch/save", (batch_id, values) => ({ batch_id, ...values })),
  undoBatch: ws<null, [string]>("batch/undo", (batch_id) => ({ batch_id })),
  deleteBatch: ws<null, [string]>("batch/delete", (batch_id) => ({ batch_id })),
  saveCollection: ws<Collection, [Partial<CollectionFields>, string?]>("collection/save", (values, collection_id) => ({ ...values, ...(collection_id && { collection_id }) })),
  putInCollection: ws<Collection, [string, string, boolean]>("collection/drink", (collection_id, drink_id, inside) => ({ collection_id, drink_id, inside })),
  deleteCollection: ws<null, [string]>("collection/delete", (collection_id) => ({ collection_id })),
  saveEvening: ws<Evening, [Partial<EveningFields>, string?]>("evening/save", (values, evening_id) => ({ ...values, ...(evening_id && { evening_id }) })),
  endEvening: ws<Evening, [string]>("evening/end", (evening_id) => ({ evening_id })),
  deleteEvening: ws<null, [string]>("evening/delete", (evening_id) => ({ evening_id })),
  /** The queue comes over HTTP, since there are names in it and Home Assistant can log what goes over the websocket. */
  async orders(hass: Hass): Promise<Order[]> {
    const response = await hass.fetchWithAuth("/api/swizzle/orders");
    return response.ok ? ((await response.json()) as Order[]) : [];
  },
  /** Made, or handed over: logged as any other, but tap water, which isn't. `serving` is for what is served as it is. */
  orderMade: ws<Pour | null, [string, { serving?: "glass" | "bottle"; batch_id?: string }?]>("order/made", (order_id, how) => ({ order_id, ...how })),
  declineOrder: ws<null, [string]>("order/decline", (order_id) => ({ order_id })),
  startBlind: ws<BlindTest, [string | null, string, { version_id?: string; item_id?: string }[]]>("blind/start", (name, bar_id, numbers) => ({ name, bar_id, numbers })),
  scoreBlind: ws<null, [string, Scores]>("blind/score", (test_id, scores) => ({ test_id, scores })),
  /** A guest's score, by whoever set the test up. With an id it corrects one. */
  writeDown: ws<null, [string, string | null, Scores, string?]>("blind/write_down", (test_id, name, scores, guest_id) => ({ test_id, name, scores, ...(guest_id && { guest_id }) })),
  strikeOut: ws<null, [string, string]>("blind/strike_out", (test_id, guest_id) => ({ test_id, guest_id })),
  revealBlind: ws<BlindTest, [string]>("blind/reveal", (test_id) => ({ test_id })),
  deleteBlind: ws<null, [string]>("blind/delete", (test_id) => ({ test_id })),
  setFavourite: ws<string[], [string, boolean]>("version/favourite", (version_id, on) => ({ version_id, on })),
  setPhotos: ws<null, [PhotosOf, string, string[]]>("photos/set", (of, id_of, photo_ids) => ({ of, id_of, photo_ids })),
  addToList: ws<{ added: string[]; already: string[] }, [{ item_ids?: string[]; ingredient_ids?: string[]; amounts?: Record<string, string> }]>("shopping/add", (wanted) => wanted),
  undoBought: ws<null, [string]>("shopping/undo", (entry_id) => ({ entry_id })),
  dismissBought: ws<null, [string]>("shopping/dismiss", (entry_id) => ({ entry_id })),
  saveSettings: ws<null, [Partial<Omit<Settings, "locations" | "glass_ml">> & { guest_remote?: boolean; glass_ml?: Partial<Settings["glass_ml"]> }]>("settings/save", (values) => values),
  savePlaces: ws<Place[], [Partial<Place>[]]>("locations/save", (locations) => ({ locations })),
  phones: ws<OrderPhone[], []>("phones", () => ({})),
  users: ws<{ people: (Person & { admin: boolean })[]; read_only_users: string[] }, []>("access/users", () => ({})),
  saveReadOnly: ws<string[], [string[]]>("access/save", (read_only_users) => ({ read_only_users })),
  applyImport: ws<Imported, [string, boolean, Record<string, string>]>("import/apply", (token, theirs, people) => ({ token, theirs, people })),
};
