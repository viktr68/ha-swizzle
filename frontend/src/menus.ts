// Menus and evenings (SPEC §4, §7, §7c): what is on a menu at a bar, and what so many drinks take. No drawing here.

import type { Bar, Batch, Evening, Item, LineMatch, Menu, MenuEntry, Need, Pour, Served, SwizzleData } from "./api.ts";
import { showDate } from "./freshness.ts";
import { language, t, type Key } from "./i18n/index.ts";
import { dayOf } from "./log.ts";
import { ALL, itemName, type Catalog } from "./model.ts";
import type { Found, Readiness } from "./readiness.ts";
import { amountText, type Cookbook, type Drink, type Version } from "./recipes.ts";
import { fromMl } from "./units.ts";

/** What is always at hand, and can be on a menu without being in the bar. */
export const WATER = "water";

/** What a screen or a card needs to say what is on a menu. */
export interface Home {
  data: SwizzleData;
  catalog: Catalog;
  book: Cookbook;
  ready: Readiness;
}

export type Group = "drink" | Served["group"];
/** In the order guests are shown them. */
export const GROUPS: Group[] = ["drink", "beer", "wine", "soft", "other"];
export const groupName = (group: Group): string => (group === "drink" ? t("nav.drinks") : t(`served.${group}` as Key));

const GROUP_OF: Record<string, Group> = { beer_cider: "beer", wine: "wine", fortified_wine: "wine", juice: "soft", mixer: "soft" };
export const groupOf = (kind: string | undefined): Group => GROUP_OF[kind ?? ""] ?? "other";

/** One thing on a menu, as it is at the bar looked at. */
export interface OnMenu {
  entry: MenuEntry;
  key: string;
  group: Group;
  name: string;
  glass: string | null;
  photo?: string;
  /** Guests can have it now. */
  can: boolean;
  /** Left out of everything guests look at, though it is on the menu. */
  off: boolean;
  /** A drink, and how ready it is. */
  drink?: Drink;
  version?: Version;
  found?: Found;
  /** The bottle it is poured from, when it was mixed ahead (SPEC §7d), and where that is. */
  bottle?: { batch: Batch; bars: Bar[] };
  /** Something served as it is, and the bar it has to be fetched from. */
  item?: Item;
  fetch?: Bar;
  /** A kind of beer, wine or soft drink, for an evening that is prepared. */
  kind?: string;
}

export const entryKey = (entry: MenuEntry): string => entry.version_id ?? entry.item_id ?? entry.ingredient_id ?? "";
export const entryOf = (key: keyof MenuEntry, id: string): MenuEntry => ({ version_id: null, item_id: null, ingredient_id: null, [key]: id });

/** Whether any of it counts, as in matching.py: a spare only needs opening. */
const onHand = (item: Item): boolean => item.status !== "out" || item.spares > 0;
const fold = (text: string | null): string | null => text?.trim().toLocaleLowerCase() ?? null;
const same = (a: Item, b: Item): boolean =>
  a.ingredient_id === b.ingredient_id && a.vintage === b.vintage && fold(a.label) === fold(b.label) && fold(a.producer) === fold(b.producer);

/** What an entry is, at a bar or anywhere. Undefined for one that points at nothing. */
export function onMenu({ data, catalog, book, ready }: Home, entry: MenuEntry, choice: string): OnMenu | undefined {
  const key = entryKey(entry);
  const version = book.version(entry.version_id);
  if (version) {
    const drink = book.drink(version.drink_id)!;
    const found = ready.version(version.id, choice);
    const bottle = ready.bottled({ version_id: version.id }, choice);
    const name = version === drink.house ? drink.name : ready.versionName(version);
    return { entry, key, group: "drink", name, glass: version.glass, photo: book.cover(drink, version), can: !!bottle || found.match.state !== "short", off: drink.off_menu, drink, version, found, bottle };
  }
  const item = data.items.find((one) => one.id === entry.item_id);
  if (item) {
    const used = new Set(ready.used.map((bar) => bar.id));
    const there = data.items.filter((one) => onHand(one) && (one.bar_id === null || used.has(one.bar_id)) && same(one, item));
    const here = there.some((one) => one.bar_id === null || choice === ALL || one.bar_id === choice);
    const fetch = here ? undefined : ready.used.find((bar) => there.some((one) => one.bar_id === bar.id));
    const group = groupOf(catalog.get(item.ingredient_id)?.kind);
    return { entry, key, group, name: itemName(item, catalog), glass: item.glass ?? catalog.glass(item.ingredient_id), photo: catalog.cover(item), can: there.length > 0, off: item.off_menu, item, fetch };
  }
  if (entry.ingredient_id !== WATER) return aKind({ data, catalog, ready }, entry, choice);
  const bars = choice === ALL ? ready.used.map((bar) => bar.id) : [choice];
  const can = bars.some((bar) => ready.matches.bars[bar].served.some((one) => one.item_id === null));
  return { entry, key, group: "soft", name: t("served.tapWater"), glass: catalog.glass(WATER) ?? "highball", photo: catalog.lead(WATER)?.id, can, off: false };
}

/** A kind of beer, wine or soft drink (SPEC §7e): whatever the bar has of it. */
function aKind({ data, catalog, ready }: Omit<Home, "book">, entry: MenuEntry, choice: string): OnMenu | undefined {
  const id = entry.ingredient_id;
  const one = id ? catalog.get(id) : undefined;
  if (!id || !one) return undefined;
  const bars = new Set<string | null>([null, ...(choice === ALL ? ready.used.map((bar) => bar.id) : [choice])]);
  const can = data.items.some((item) => item.serve && onHand(item) && bars.has(item.bar_id) && catalog.line(item.ingredient_id).some((above) => above.id === id));
  return { entry, key: id, group: groupOf(one.kind), name: one.name, glass: catalog.glass(id), photo: catalog.lead(id)?.id, can, off: false, kind: id };
}

/** A menu group by group, each in the order it was put in. `guests`: as they are shown it. */
export function menuGroups(home: Home, menu: Menu, choice: string, guests = false): { group: Group; things: OnMenu[] }[] {
  const all = menu.entries.flatMap((entry) => onMenu(home, entry, choice) ?? []).filter((one) => !guests || !one.off);
  return GROUPS.map((group) => ({ group, things: all.filter((one) => one.group === group) })).filter(({ things }) => things.length);
}

/** What guests get to see of a menu: not what is left out for them, nor what can't be made when the menu says so. */
export const guestGroups = (home: Home, menu: Menu, choice: string): { group: Group; things: OnMenu[] }[] =>
  menuGroups(home, menu, choice, true)
    .map(({ group, things }) => ({ group, things: things.filter((one) => one.can || !menu.only_makeable) }))
    .filter(({ things }) => things.length);

/** What is in a drink; what a bottle is and who made it. */
export const aboutOf = (one: OnMenu, catalog: Catalog): string =>
  one.version
    ? one.version.lines.map((line) => catalog.inline(line.ingredient_id)).join(", ")
    : [one.item?.label ? catalog.name(one.item.ingredient_id) : "", one.item?.producer].filter(Boolean).join(" · ");

// --- For guests ------------------------------------------------------------------

/** Whether there is enough of something. */
export type Have = "there" | "elsewhere" | "little" | "buy";

export function haveOf(state: LineMatch | null): Have {
  if (!state) return "there";
  if (state.how === "missing") return "buy";
  if (state.how === "not_enough") return "little";
  return (state.how === "fetch" || state.how === "swap") && state.fetch.length ? "elsewhere" : "there";
}

/** "480 ml", "8 dashes · 2 pieces", or nothing for ice. */
export function needText(need: Need, data: SwizzleData): string {
  const unit = data.settings.units;
  const units = Object.entries(need.units).map(([one, amount]) => amountText({ amount: one === "top_up" || one === "rinse" ? null : amount, unit: one }));
  return [need.ml === null ? "" : amountText({ amount: fromMl(need.ml, unit), unit }), ...units].filter(Boolean).join(" · ");
}

// --- Evenings ----------------------------------------------------------------------

/** One that nobody ends is over after this, as in evenings.py. */
const LONGEST = 24 * 3600 * 1000;
export const isOn = (evening: Evening, now = Date.now()): boolean => evening.ended_at === null && now < Date.parse(evening.started_at) + LONGEST;

export const eveningName = (evening: Evening): string => evening.name ?? showDate(dayOf(evening.started_at));

export const eveningBar = (evening: Evening, data: SwizzleData): string => data.bars.find((bar) => bar.id === evening.bar_id)?.name ?? evening.gone?.bar ?? "";
export const eveningMenu = (evening: Evening, data: SwizzleData): Menu | undefined => data.menus.find((menu) => menu.id === evening.menu_id);

export const clock = (moment: string): string => new Date(moment).toLocaleTimeString(language(), { hour: "2-digit", minute: "2-digit" });
/** "30 Dec 2026 19:00–23:30", or since when it has been on. */
export function eveningTime(evening: Evening): string {
  const start = `${showDate(dayOf(evening.started_at))} ${clock(evening.started_at)}`;
  if (!evening.ended_at) return isOn(evening) ? t("evening.since", { time: clock(evening.started_at) }) : start;
  const next = dayOf(evening.ended_at) === dayOf(evening.started_at) || Date.parse(evening.ended_at) - Date.parse(evening.started_at) < LONGEST;
  return `${start}–${next ? "" : `${showDate(dayOf(evening.ended_at))} `}${clock(evening.ended_at)}`;
}

/** Newest first, with the ones that are on before all others. */
export const eveningsOf = (data: SwizzleData): Evening[] =>
  [...data.evenings].sort((a, b) => Number(isOn(b)) - Number(isOn(a)) || Date.parse(b.started_at) - Date.parse(a.started_at));

/** What was made there, in the order it was. */
export const poursOf = (evening: Evening, pours: Pour[]): Pour[] => pours.filter((pour) => pour.evening_id === evening.id).reverse();
