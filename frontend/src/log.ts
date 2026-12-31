// The log: what was made, and what was served as it is, named and counted (SPEC §4, Pour; §7). No drawing here.

import type { Item, Pour, SwizzleData } from "./api.ts";
import { t } from "./i18n/index.ts";
import { itemName, type Catalog } from "./model.ts";
import type { Cookbook, Version } from "./recipes.ts";

/** What makes two bottles the same thing: a rating of one is a rating of the other (SPEC §4a). */
export type Thing = Pick<Item, "ingredient_id" | "label" | "producer" | "vintage">;

export interface LogFilters {
  /** "" for everything, "drinks", "served", or one of them by its `what`. */
  what: string;
  /** Who made it, by user id. */
  who: string;
  /** "" for all, "5".."3" for that many stars and up, "none" for what the viewer hasn't rated. */
  rating: string;
}
export const NO_LOG_FILTERS: LogFilters = { what: "", who: "", rating: "" };

const thingKey = ({ ingredient_id, label, producer, vintage }: Thing): string => `thing:${JSON.stringify([ingredient_id, label, producer, vintage])}`;

export class Log {
  /** Newest first. */
  readonly pours: Pour[];
  private data: SwizzleData;
  private catalog: Catalog;
  private book: Cookbook;

  constructor(data: SwizzleData, catalog: Catalog, book: Cookbook) {
    this.data = data;
    this.catalog = catalog;
    this.book = book;
    this.pours = [...data.pours].sort((a, b) => Date.parse(b.made_on) - Date.parse(a.made_on));
  }

  pour(id: string): Pour | undefined {
    return this.pours.find((one) => one.id === id);
  }
  item(pour: Pour): Item | undefined {
    return pour.item_id ? this.data.items.find((one) => one.id === pour.item_id) : undefined;
  }

  /** What was served as it is, also when it is no longer there. Undefined for a drink. */
  thing(pour: Pour): Thing | undefined {
    const { ingredient_id, label = null, producer = null, vintage = null } = pour.gone ?? {};
    return this.item(pour) ?? (ingredient_id ? { ingredient_id, label, producer, vintage } : undefined);
  }

  /** What a pour is of, to put those of the same together. */
  what(pour: Pour): string {
    const thing = this.thing(pour);
    return thing ? thingKey(thing) : `drink:${pour.drink_id ?? pour.gone?.drink ?? ""}`;
  }

  name(pour: Pour): string {
    const thing = this.thing(pour);
    if (thing) return itemName(thing, this.catalog);
    return this.book.drink(pour.drink_id)?.name ?? pour.gone?.drink ?? "";
  }

  /** Which version it was, when that needs saying. */
  versionName(pour: Pour): string {
    const version = this.book.version(pour.version_id);
    if (!version) return pour.gone?.version ?? "";
    return this.book.drink(version.drink_id)!.versions.length > 1 ? version.name : "";
  }

  glass(pour: Pour): string | null {
    const thing = this.thing(pour);
    if (thing) return this.item(pour)?.glass ?? this.catalog.glass(thing.ingredient_id);
    return (this.book.version(pour.version_id) ?? this.book.drink(pour.drink_id)?.house)?.glass ?? null;
  }

  /** Its own photo, else the one of what it is of. */
  photo(pour: Pour): string | undefined {
    if (pour.photo_ids.length) return pour.photo_ids[0];
    const thing = this.thing(pour);
    if (thing) return this.catalog.cover({ ingredient_id: thing.ingredient_id, photo_ids: this.item(pour)?.photo_ids ?? [] });
    const drink = this.book.drink(pour.drink_id);
    return drink && this.book.cover(drink, this.book.version(pour.version_id));
  }

  barName(pour: Pour): string {
    return this.data.bars.find((bar) => bar.id === pour.bar_id)?.name ?? pour.gone?.bar ?? "";
  }

  /** How many there were: "2 glasses". Nothing for one drink. */
  howMany(pour: Pour): string {
    const count = pour.servings;
    if (pour.serving) return t(pour.serving === "bottle" ? "log.bottles" : "log.glasses", { count });
    return count > 1 ? t("log.drinks", { count }) : "";
  }

  person(id: string | null): string {
    return (id && this.data.people[id]) || t("log.someone");
  }

  /** Whether the viewer may change it: a read-only user only what they logged themselves (SPEC §10). */
  canChange(pour: Pour): boolean {
    const { read_only, user_id } = this.data.access;
    return !read_only || (user_id !== null && pour.made_by === user_id);
  }

  /** The viewer's own stars. */
  own(pour: Pour): number | null {
    return pour.ratings[this.data.access.user_id ?? ""] ?? null;
  }

  /** What everybody thinks of these pours, on average, and how many said so. */
  rated(pours: Pour[]): { stars: number; count: number } | undefined {
    const all = pours.flatMap((pour) => Object.values(pour.ratings));
    return all.length ? { stars: all.reduce((sum, one) => sum + one, 0) / all.length, count: all.length } : undefined;
  }

  ofDrink(id: string): Pour[] {
    return this.pours.filter((pour) => pour.drink_id === id);
  }
  /** Of the same thing as this item, at any bar and from bottles that are gone. */
  ofThing(item: Thing): Pour[] {
    const key = thingKey(item);
    return this.pours.filter((pour) => this.what(pour) === key);
  }

  /** Each thing in the log once, for the filter. */
  whats(served: boolean): { what: string; name: string }[] {
    const seen = new Map<string, string>();
    for (const pour of this.pours) if (!!this.thing(pour) === served) seen.set(this.what(pour), this.name(pour));
    return [...seen].map(([what, name]) => ({ what, name })).sort((a, b) => a.name.localeCompare(b.name));
  }
  /** Those who have made something. */
  makers(): { id: string; name: string }[] {
    return [...new Set(this.pours.map((pour) => pour.made_by))].filter((id) => id !== null).map((id) => ({ id, name: this.person(id) }));
  }

  filter({ what, who, rating }: LogFilters): Pour[] {
    return this.pours.filter((pour) => {
      if (what === "drinks" || what === "served") {
        if (!!this.thing(pour) !== (what === "served")) return false;
      } else if (what && this.what(pour) !== what) return false;
      if (who && pour.made_by !== who) return false;
      if (rating === "none") return this.own(pour) === null;
      return !rating || (this.rated([pour])?.stars ?? 0) >= Number(rating);
    });
  }

  /** The recipe as it was made: the version's, with what was done differently. */
  made(pour: Pour): Version | undefined {
    const version = this.book.version(pour.version_id);
    return version && { ...version, ...pour.changes };
  }
}

const two = (n: number) => String(n).padStart(2, "0");
/** The day something was made, on this device's calendar. */
export const dayOf = (moment: string): string => {
  const at = new Date(moment);
  return `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
};
/** A moment as a date and time field has it, and back. */
export const toField = (moment: string): string => {
  const at = new Date(moment);
  return `${dayOf(moment)}T${two(at.getHours())}:${two(at.getMinutes())}`;
};
export const fromField = (value: string): string => new Date(value).toISOString();

/** Pours day by day, in the order they come. */
export function byDay(pours: Pour[]): { day: string; pours: Pour[] }[] {
  const days: { day: string; pours: Pour[] }[] = [];
  for (const pour of pours) {
    const day = dayOf(pour.made_on);
    if (days.at(-1)?.day === day) days.at(-1)!.pours.push(pour);
    else days.push({ day, pours: [pour] });
  }
  return days;
}
