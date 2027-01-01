// What can be made, in words. The server has worked it out (matching.py, SPEC §5); here it is only
// looked up for the bar the user looks at, and named. No drawing here.

import { STATES, type Bar, type Batch, type Fetch, type Item, type LineMatch, type Match, type Matches, type Served, type SwizzleData, type Swap, type Want, type Line } from "./api.ts";
import { pastList } from "./freshness.ts";
import { language, t, type Key } from "./i18n/index.ts";
import { ALL, inUse, itemName, mixes, onHand, pickBarInUse, type Catalog } from "./model.ts";
import { amountText, listOf, type Cookbook, type Drink, type Version } from "./recipes.ts";
import { fromMl, roughMl } from "./units.ts";
import { waysText } from "./ways.ts";

/** A version as it is at a bar. */
export interface Found {
  version: Version;
  match: Match;
  /** The bar this is said about, and all where it is as good: more than one only when looking at them all. */
  bar: Bar;
  bars: Bar[];
}

/** One thing served as it is, and what to say about where it is. */
export interface OnOffer {
  id: string | null;
  name: string;
  about: string;
  glass: string | null;
  photo?: string;
  /** It stands at another bar. */
  fetch: boolean;
  /** Left out of everything guests look at. */
  off: boolean;
}
/** Something to use up, and what to make with it. */
export interface ToUse {
  item: Item;
  drinks: Found[];
}
/** How many drinks are named for each, as in matching.py. */
const FIRST_DRINKS = 3;

export const GROUPS = ["beer", "wine", "soft", "other"] as const;

export class Readiness {
  readonly matches: Matches;
  readonly used: Bar[];
  private data: SwizzleData;
  private catalog: Catalog;
  private book: Cookbook;

  constructor(data: SwizzleData, catalog: Catalog, book: Cookbook) {
    this.data = data;
    this.catalog = catalog;
    this.book = book;
    this.matches = data.matches;
    this.used = inUse(data);
  }

  /** The bar to look at, or all of them. */
  pick(remembered: string | null): string {
    return pickBarInUse(this.data, remembered);
  }

  private bar(id: string): Bar {
    return this.data.bars.find((bar) => bar.id === id)!;
  }

  /** A drink's most ready version, at a bar or anywhere. */
  drink(drink: Drink, choice: string): Found {
    const at = choice === ALL ? this.matches.drinks[drink.id].at : [{ bar_id: choice, version_id: this.matches.bars[choice].drinks[drink.id] }];
    const { bar_id, version_id } = at[0];
    return { version: this.book.version(version_id)!, match: this.matches.bars[bar_id].versions[version_id], bar: this.bar(bar_id), bars: at.map((one) => this.bar(one.bar_id)) };
  }

  /** One version, at a bar or where it is the most ready. */
  version(id: string, choice: string): Found {
    const ids = choice === ALL ? this.used.map((bar) => bar.id) : [choice];
    const of = (bar: string) => this.matches.bars[bar].versions[id];
    const best = Math.min(...ids.map((bar) => STATES.indexOf(of(bar).state)));
    const at = ids.filter((bar) => STATES.indexOf(of(bar).state) === best);
    return { version: this.book.version(id)!, match: of(at[0]), bar: this.bar(at[0]), bars: at.map((bar) => this.bar(bar)) };
  }

  /** Whether what waits for a batch is there, at a bar or where it is best (SPEC §7d). Undefined: it is empty, or not there. */
  batch({ id }: Batch, choice: string): { match: Match; bar: Bar } | undefined {
    const at = (choice === ALL ? this.used : this.used.filter((bar) => bar.id === choice)).flatMap((bar) => {
      const match = this.matches.bars[bar.id].batches[id];
      return match ? [{ match, bar }] : [];
    });
    return at.sort((a, b) => STATES.indexOf(a.match.state) - STATES.indexOf(b.match.state))[0];
  }

  /** The bottle to pour a drink or a version from, at a bar or anywhere, and where that is. */
  bottled(of: { drink_id: string } | { version_id: string }, choice: string): { batch: Batch; version: Version; bars: Bar[] } | undefined {
    const at = (choice === ALL ? this.used : this.used.filter((bar) => bar.id === choice)).flatMap((bar) => {
      const one = this.matches.bars[bar.id].bottled.find((some) => ("drink_id" in of ? some.drink_id === of.drink_id : some.version_id === of.version_id));
      return one ? [{ one, bar }] : [];
    });
    const batch = at.length && this.data.batches.find((some) => some.id === at[0].one.batch_id);
    return batch ? { batch, version: this.book.version(at[0].one.version_id)!, bars: at.map(({ bar }) => bar) } : undefined;
  }

  /** What an item or a staple at another bar is called inside a sentence. */
  private thing({ ingredient_id, item_id }: { ingredient_id: string; item_id: string | null }): string {
    const item = this.data.items.find((one) => one.id === item_id);
    if (!item) return this.catalog.inline(ingredient_id);
    return item.label ? itemName(item, this.catalog) : this.catalog.inline(item.ingredient_id);
  }

  /** "gin and Campari from Cabinet, lemons from Cellar" */
  private from(fetch: Fetch[]): string {
    const bars = [...new Set(fetch.map((one) => one.bar_id))];
    return bars.map((bar) => t("ready.from", { names: listOf(fetch.filter((one) => one.bar_id === bar).map((one) => this.thing(one))), bar: this.bar(bar).name })).join(", ");
  }

  names(ingredients: string[]): string {
    return listOf(ingredients.map((id) => this.catalog.inline(id)));
  }

  /** "bourbon for rye whiskey" */
  swaps(swaps: Swap[]): string {
    return listOf(swaps.map((one) => t("swap.one", { use: this.catalog.inline(one.use), for: this.catalog.inline(one.for) })));
  }

  /** What is past its best, and why; "" when nothing is. */
  past(ids: string[] | undefined): string {
    const list = ids?.length ? pastList(ids, this.data, this.catalog) : "";
    return list && t("fresh.past", { reason: list });
  }

  /** How ready it is, in a line: "Ready", "Fetch Campari from Cellar", "Missing: lemons". A swap is always named. */
  text({ match, bar, bars }: Found, choice: string): string {
    const several = choice === ALL && this.used.length > 1;
    if (match.state === "ready") return several ? t("ready.readyAt", { bars: listOf(bars.map((one) => one.name)) }) : t("ready.ready");
    const fetch = match.fetch.length ? t(several ? "ready.fetchAt" : "ready.fetch", { list: this.from(match.fetch), bar: bar.name }) : "";
    const short = match.buy.length ? t("ready.short", { count: match.buy.length, list: this.names(match.buy) }) : "";
    const swap = match.swaps.length ? t(several && match.state === "swap" ? "swap.withAt" : "swap.with", { list: this.swaps(match.swaps), bar: bar.name }) : "";
    return [short, fetch, swap].filter(Boolean).join(" · ");
  }

  /** How to make an ingredient from what it can be made from: "squeeze lemon". */
  made(id: string): string {
    const { made: how, from = [] } = this.catalog.get(id)!;
    const names = from.map((one) => this.catalog.inline(one));
    return t(`made.${how ?? "other"}` as Key, { from: listOf(names), a: names[0], b: names[1] });
  }

  /** What to say about one line of a recipe, which asks for this ingredient. */
  line(found: LineMatch, asked: string): string {
    if (found.how === "missing") return found.buy === asked ? t("ready.missing") : t("ready.missingBuy", { name: this.catalog.inline(found.buy) });
    if (found.how === "not_enough") {
      if (found.left === null) return "";
      const unit = this.data.settings.units;
      return t("ready.notEnough", { left: amountText({ amount: fromMl(found.left, unit), unit }) });
    }
    if (found.how === "made") return this.made(found.made);
    if (found.how === "other_bottle") return t("ready.instead", { name: this.thing({ ingredient_id: "", item_id: found.item_id }) });
    if (found.how === "there") return "";
    const how = [this.from(found.fetch), found.made ? this.made(found.made) : ""];
    if (found.how === "fetch") return how.filter(Boolean).join(" · ");
    // The ingredient that stands in, with the name on the bottle when that is another.
    const item = found.fetch.length ? undefined : this.data.items.find((one) => one.id === found.item_id);
    const use = this.catalog.inline(found.use);
    return [t("swap.line", { name: item?.label ? `${use} (${itemName(item, this.catalog)})` : use }), ...how].filter(Boolean).join(" · ");
  }

  /** How an item is served as it is: as it says itself, else as is usual for its style (SPEC §4a). */
  ways(item: Item): string[] {
    return item.ways ?? this.catalog.ways(item.ingredient_id);
  }

  /** What at a bar counts as an ingredient by the tree (SPEC §5), in the order matching.py takes it. */
  private at(bar: string, ingredient: string): Item[] {
    const past = ({ id }: Item) => Number(this.data.fresh[id]?.state === "past");
    return this.data.items
      .filter((item) => (item.bar_id === bar || item.bar_id === null) && this.catalog.countsAs(item.ingredient_id).has(ingredient))
      .sort((a, b) => past(a) - past(b) || Number(a.bar_id === null) - Number(b.bar_id === null) || Number(a.status !== "have") - Number(b.status !== "have"));
  }

  /** The same bottle at the bar and shared by all is one to choose. */
  private distinct(items: Item[]): Item[] {
    const names = items.map((item) => itemName(item, this.catalog));
    return items.filter((_, i) => names.indexOf(names[i]) === i);
  }

  /**
   * The bottles at a bar that a line can be poured from, when that says more than the recipe does: not "lemons"
   * for lemons, nor what is said already of the bottle the line names, or of one that stands in.
   */
  bottles(line: Line, found: LineMatch | null, bar: string): Item[] {
    if (found && !["there", "swap", "other_bottle"].includes(found.how)) return [];
    if (line.item_id && found?.how !== "other_bottle") return [];
    const asked = found?.how === "swap" ? found.use : line.ingredient_id;
    const need = roughMl({ ...line, amount: line.amount ?? 1 });
    const enough = (item: Item) => {
      if (item.remaining_ml === null || !item.size_ml) return true;
      const left = item.remaining_ml + item.spares * item.size_ml;
      return left > 0 && (line.unit === "top_up" || left >= need);
    };
    const there = this.distinct(this.at(bar, asked).filter((item) => mixes(item) && enough(item)));
    // One that stands in, or that is there instead of another, is named in the line itself.
    if (found && found.how !== "there" && there.length < 2) return [];
    return there.some((item) => itemName(item, this.catalog) !== this.catalog.name(asked)) ? there : [];
  }

  /** What there is at a bar for a line that lacks something, but is kept out of drinks. */
  keptOut(line: Line, found: LineMatch | null, bar: string): Item[] {
    if (!found || !["missing", "not_enough"].includes(found.how)) return [];
    return this.distinct(this.at(bar, line.ingredient_id).filter((item) => item.unmixed && onHand(item)));
  }

  /** What is served as it is, group by group, what is here before what has to be fetched. */
  served(choice: string): { group: Served["group"]; items: OnOffer[] }[] {
    const seen = new Map<string | null, { one: Served; bars: Bar[] }>();
    for (const bar of choice === ALL ? this.used : [this.bar(choice)]) {
      for (const one of this.matches.bars[bar.id].served) {
        if (choice === ALL && one.state === "fetch") continue; // it is listed at its own bar
        const there = seen.get(one.item_id);
        if (there) there.bars.push(bar);
        else seen.set(one.item_id, { one, bars: [bar] });
      }
    }
    const offers = [...seen.values()].map(({ one, bars }) => {
      const item = this.data.items.find((other) => other.id === one.item_id);
      const where = one.state === "fetch" ? t("ready.fetchFrom", { bar: this.bar(one.bar_id!).name }) : choice === ALL && bars.length < this.used.length ? bars[0].name : "";
      const what = item?.label ? this.catalog.name(item.ingredient_id) : "";
      const offer: OnOffer = {
        id: one.item_id,
        name: item ? itemName(item, this.catalog) : t("served.tapWater"),
        about: [what, item?.producer, item ? waysText(this.ways(item)) : "", where].filter(Boolean).join(" · "),
        fetch: one.state === "fetch",
        off: !!item?.off_menu,
        glass: item ? (item.glass ?? this.catalog.glass(item.ingredient_id)) : this.catalog.glass("still_water"),
        photo: item ? this.catalog.cover(item) : this.catalog.lead("still_water")?.id,
      };
      return { one, offer };
    });
    const order = (o: (typeof offers)[number]) => (o.one.item_id === null ? 1 : o.one.state === "fetch" ? 2 : 0);
    offers.sort((a, b) => order(a) - order(b) || a.offer.name.localeCompare(b.offer.name, language()));
    return GROUPS.map((group) => ({ group, items: offers.filter((o) => o.one.group === group).map((o) => o.offer) })).filter((one) => one.items.length);
  }

  /** What to use first, the soonest first (SPEC §7c). What all bars share is there once. */
  first(choice: string): ToUse[] {
    const seen = new Map<string, ToUse>();
    for (const bar of choice === ALL ? this.used : [this.bar(choice)]) {
      const { first, versions } = this.matches.bars[bar.id];
      for (const { item_id, drinks } of first) {
        const item = this.data.items.find((one) => one.id === item_id)!;
        const there = seen.get(item_id) ?? { item, drinks: [] };
        seen.set(item_id, there);
        for (const { drink_id, version_id } of drinks) {
          if (there.drinks.some((one) => one.version.drink_id === drink_id)) continue;
          there.drinks.push({ version: this.book.version(version_id)!, match: versions[version_id], bar, bars: [bar] });
        }
      }
    }
    const until = ({ item }: ToUse) => this.data.fresh[item.id]?.until ?? "";
    return [...seen.values()]
      .map(({ item, drinks }) => ({ item, drinks: drinks.sort((a, b) => STATES.indexOf(a.match.state) - STATES.indexOf(b.match.state)).slice(0, FIRST_DRINKS) }))
      .sort((a, b) => until(a).localeCompare(until(b)));
  }

  /** A version's name among others: the drink's, with its own when there is more than one. Its own alone when that
   * says which drink it is: "Grand Old Fashioned". */
  versionName(version: Version): string {
    const drink = this.book.drink(version.drink_id)!;
    if (drink.versions.length < 2) return drink.name;
    const says = version.name.toLocaleLowerCase(language()).includes(drink.name.toLocaleLowerCase(language()));
    return says ? version.name : `${drink.name} (${version.name})`;
  }

  /** The drink's place on the Want to make list, while it is still to be made. */
  want(drinkId: string): Want | undefined {
    return this.data.wants.find((one) => one.drink_id === drinkId && !one.done_on);
  }
}
