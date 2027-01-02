// What the dashboard cards share (SPEC §7a): the data, loaded and followed once however many cards a
// page has, the frame of a card, and the frame of its settings form. The cards only read.

import { LitElement, css, html, nothing, type CSSResultGroup, type TemplateResult } from "lit";
import { api, type Builtin, type Hass, type Order, type SwizzleData } from "./api";
import type { App } from "./app";
import { filterOf, placeOf, type CardConfig, type FilterConfig } from "./card-options.ts";
import { collectionsOf, isGone } from "./collections.ts";
import { errorText, language, setLanguage, t, type Key } from "./i18n/index.ts";
import { ALL, Catalog } from "./model";
import { Log } from "./log";
import { follow } from "./nav";
import { Readiness, type Found } from "./readiness";
import { Cookbook, type Drink, type Version } from "./recipes";

/** What a card draws from. */
export type Home = Pick<App, "data" | "catalog" | "book" | "ready">;

/** A drink a card can show, in the version it is shown in. */
export interface OnCard extends Found {
  drink: Drink;
  /** The version is there by itself, not as the best way to the drink. */
  only?: Version;
  can: boolean;
}

/** The drinks a card's filters leave, without what isn't for guests. `each`: every version by itself. Undefined: its collection was deleted. */
export function drinksFor({ book, data, ready }: Home, config: FilterConfig, choice: string, each = false): OnCard[] | undefined {
  if (isGone(config.collection ?? "", data)) return undefined;
  const filter = filterOf(config, book.lists.occasions);
  return (each ? book.each(filter) : book.search("", filter))
    .filter(({ drink }) => !drink.off_menu)
    .map(({ drink, version: only }) => {
      const bottle = ready.bottled(only ? { version_id: only.id } : { drink_id: drink.id }, choice);
      const there = bottle && ready.batch(bottle.batch, bottle.bars[0].id);
      const found = there ? { ...there, version: bottle.version, bars: bottle.bars } : only ? ready.version(only.id, choice) : ready.drink(drink, choice);
      return { ...found, drink, only, can: !!there || ["ready", "swap"].includes(found.match.state) };
    });
}

// --- One load and one subscription for all cards ---------------------------------

type Listener = () => void;
/** Changes often come several at a time. */
const SETTLE_MS = 200;
/** While Home Assistant starts, the cards are there before Swizzle is. */
const RETRY_MS = 10000;

class Source {
  error: unknown;
  private data?: SwizzleData;
  private builtin?: Builtin;
  private home?: Home;
  private homeLanguage = "";
  private listeners = new Set<Listener>();
  private hass?: Hass;
  private stop?: Promise<() => void>;
  private timer?: ReturnType<typeof setTimeout>;
  /** What guests asked for, with their names: only asked for while a card shows it (SPEC §7a). */
  orders: Order[] = [];
  private ordered = new Set<Listener>();
  private asked = 0;

  /** Named in the language of now, so it is made again when that changes. */
  get now(): Home | undefined {
    if (!this.data || !this.builtin) return undefined;
    if (!this.home || this.homeLanguage !== language()) {
      const catalog = new Catalog(this.builtin, this.data.ingredients, this.data.ingredient_overrides);
      const book = new Cookbook(this.builtin, this.data, catalog);
      this.home = { data: this.data, catalog, book, ready: new Readiness(this.data, catalog, book) };
      this.homeLanguage = language();
    }
    return this.home;
  }

  attach(hass: Hass, listener: Listener, orders: boolean): () => void {
    this.hass = hass;
    this.listeners.add(listener);
    if (orders) this.ordered.add(listener);
    if (this.listeners.size === 1) this.start();
    else if (orders && this.ordered.size === 1) void this.loadOrders();
    return () => {
      this.listeners.delete(listener);
      this.ordered.delete(listener);
      if (!this.ordered.size) this.orders = [];
      if (!this.listeners.size) this.end();
    };
  }

  private start() {
    this.hass!.connection?.addEventListener("ready", this.soon);
    this.subscribe();
    void this.load();
  }

  private subscribe() {
    if (this.stop) return;
    const stop = this.hass!.connection?.subscribeMessage<{ orders?: boolean }>((event) => void (event?.orders ? this.loadOrders() : this.soon()), { type: "swizzle/subscribe" });
    this.stop = stop;
    stop?.catch(() => (this.stop = undefined));
  }

  private end() {
    this.hass?.connection?.removeEventListener("ready", this.soon);
    void this.stop?.then((stop) => stop()).catch(() => undefined);
    this.stop = undefined;
    clearTimeout(this.timer);
  }

  private soon = () => {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load(), SETTLE_MS);
  };

  /** After a change made here: at once, orders and all. */
  refresh(): Promise<void> {
    return this.load();
  }

  private async loadOrders() {
    if (!this.ordered.size) return;
    const asked = ++this.asked;
    // A read-only user doesn't see the queue (SPEC §7b).
    const orders = this.data?.access.read_only === false ? await api.orders(this.hass!).catch(() => undefined) : [];
    // Two on their way at once: the later one knows more. And the card may be gone by now.
    if (!orders || asked !== this.asked || !this.ordered.size) return;
    this.orders = orders;
    for (const listener of this.ordered) listener();
  }

  private async load() {
    try {
      this.builtin ??= await api.builtin(this.hass!);
      this.data = await api.data(this.hass!);
      this.home = undefined;
      this.error = undefined;
      this.subscribe();
    } catch (err) {
      this.error = err;
      clearTimeout(this.timer);
      if (this.listeners.size) this.timer = setTimeout(() => void this.load(), RETRY_MS);
    }
    for (const listener of this.listeners) listener();
    // The other cards don't wait for these.
    if (!this.error) await this.loadOrders();
  }
}
const source = new Source();

/** Swizzle removed, or not started yet, gets a plain line. */
function problem(err: unknown): string {
  const code = (err as { code?: string } | undefined)?.code;
  return code === "unknown_command" || code === "not_loaded" ? t("card.notLoaded") : errorText(err);
}

/** An element on the shared data. Home Assistant hands it a new `hass` with every state change in the house. */
abstract class OnHome<C extends CardConfig> extends LitElement {
  static properties = { hass: { attribute: false }, _config: { state: true }, _tick: { state: true } };
  hass!: Hass;
  _config?: C;
  _tick = 0;
  private _detach?: () => void;
  private _drawn = "";
  /** Whether it shows what guests asked for. */
  protected showsOrders = false;

  setConfig(config: C) {
    if (!config) throw new Error("No configuration");
    this._config = config;
  }

  protected scheduleUpdate(): void | Promise<unknown> {
    // Draw once the user's language is here.
    const wait = setLanguage(this.hass);
    return wait ? wait.then(() => super.scheduleUpdate()) : super.scheduleUpdate();
  }

  protected shouldUpdate(changed: Map<string, unknown>) {
    return !(changed.size === 1 && changed.has("hass") && this._detach && this._drawn === language());
  }

  protected updated() {
    this._drawn = language();
    this.follow();
  }

  connectedCallback() {
    super.connectedCallback();
    if (this.hasUpdated) this.follow();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._detach?.();
    this._detach = undefined;
  }

  private follow() {
    if (this.hass && this.isConnected) this._detach ??= source.attach(this.hass, () => this._tick++, this.showsOrders);
  }

  /** What there is to draw from, or a line about why there is nothing. */
  protected get home(): Home | undefined {
    return source.now;
  }
  protected get orders(): Order[] {
    return source.orders;
  }
  protected refresh(): Promise<void> {
    return source.refresh();
  }
  protected get problem(): string {
    return source.error ? problem(source.error) : "";
  }
}

// --- A card --------------------------------------------------------------------------

export abstract class SwizzleCard<C extends CardConfig> extends OnHome<C> {
  /** What the card is called when the user hasn't said, and where its title leads. */
  protected abstract heading(home: Home, choice: string): { title: string; path: string };
  protected abstract body(home: Home, choice: string): TemplateResult;

  getGridOptions(): Record<string, number | string> {
    return { columns: 6, min_columns: 4, rows: "auto" };
  }

  getCardSize() {
    return 4;
  }

  private _app?: App;

  /** What the rows shared with the panel ask for. */
  protected app(home: Home): App {
    if (this._app?.data === home.data && this._app.catalog === home.catalog) return this._app;
    const card = this;
    return (this._app = {
      ...home,
      get hass() {
        return card.hass;
      },
      log: new Log(home.data, home.catalog, home.book),
      canEdit: !home.data.access.read_only,
      run: async (change) => {
        try {
          const result = await change;
          await this.refresh();
          return result;
        } catch (err) {
          this.say(errorText(err));
          void this.refresh();
          return undefined;
        }
      },
      say: (text, undo) => this.say(text, undo),
    });
  }

  /** Home Assistant's own line at the bottom of the screen: a card has none. */
  private say(message: string, undo?: () => void) {
    const detail = { message, ...(undo && { action: { text: t("common.undo"), action: undo }, duration: 8000 }) };
    this.dispatchEvent(new CustomEvent("hass-notification", { detail, bubbles: true, composed: true }));
  }

  /** The bar's name when the card is for one of several. */
  protected at(home: Home, choice: string): string {
    return choice !== ALL && home.data.bars.length > 1 ? (home.data.bars.find((bar) => bar.id === choice)?.name ?? "") : "";
  }

  render() {
    const { home, _config: config } = this;
    if (!config) return nothing;
    const place = home && placeOf(home.data, config.bar);
    if (!home || !place || this.problem) return this.frame(config.title, "", html`<p class="muted">${this.problem || t("common.loading")}</p>`);
    if (!("choice" in place)) {
      const { title, path } = this.heading(home, ALL);
      return this.frame(config.title || title, path, html`<p class="muted">${"away" in place ? t("card.barAway", { bar: place.away }) : t("card.barGone")}</p>`);
    }
    const { title, path } = this.heading(home, place.choice);
    return this.frame(config.title || title, path, this.body(home, place.choice));
  }

  private frame(title: string | undefined, path: string, inside: TemplateResult) {
    return html`<ha-card><div class=${this._config!.large ? "large" : ""}>
      ${title ? html`<h2>${path ? html`<a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${title}<ha-icon icon="mdi:chevron-right"></ha-icon></a>` : title}</h2>` : nothing}
      ${inside}
    </div></ha-card>`;
  }

  /** "and 9 more", leading to where they all are. */
  protected more(count: number, path: string) {
    return count ? html`<a class="more" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${t("card.more", { count })}</a>` : nothing;
  }

  static styles: CSSResultGroup = css`
    :host {
      display: block;
      color: var(--primary-text-color);
    }
    ha-card {
      height: 100%;
      box-sizing: border-box;
      padding: 12px 16px;
      overflow: hidden;
    }
    /* For a tablet on the wall: the same card, seen from further away. */
    .large {
      zoom: 1.35;
    }
    h2 {
      margin: 0 0 8px;
      font-size: 20px;
      font-weight: 500;
      line-height: 28px;
      overflow-wrap: anywhere;
    }
    h2 a {
      color: inherit;
      text-decoration: none;
    }
    h2 ha-icon {
      --mdc-icon-size: 20px;
      color: var(--secondary-text-color);
      vertical-align: 0;
    }
    h2 a:hover {
      text-decoration: underline;
    }
    h3 {
      margin: 12px 0 4px;
      font-size: 14px;
      font-weight: 500;
      color: var(--secondary-text-color);
    }
    h2 + h3 {
      margin-top: 0;
    }
    p {
      margin: 0;
    }
    a:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
      border-radius: 4px;
    }
    .muted {
      color: var(--secondary-text-color);
      font-size: 14px;
    }
    .rows {
      display: grid;
      /* A wide card shows them side by side. */
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
      column-gap: 24px;
    }
    .row {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 48px;
      padding: 4px 0;
      color: inherit;
      text-decoration: none;
    }
    .pic {
      flex: none;
      line-height: 0;
      color: var(--secondary-text-color);
    }
    .what {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      overflow-wrap: anywhere;
    }
    .what .muted {
      font-size: 13px;
    }
    .more {
      display: inline-block;
      padding: 10px 0 4px;
      font-size: 14px;
      font-weight: 500;
      color: var(--primary-color);
      text-decoration: none;
    }
  `;
}

/** Rows that are made for the panel's lists, in a card. */
export const rowStyles = css`
  .row > .pic {
    width: 56px;
    text-align: center;
  }
  .row swizzle-photo {
    width: 56px;
    height: 56px;
  }
  ha-card {
    container-type: inline-size;
  }
  /* Half a section wide, or on a phone beside another card: stars go below, and the names before the pictures. */
  @container (max-width: 300px) {
    .row {
      flex-wrap: wrap;
      row-gap: 4px;
    }
    .row > [role="img"] {
      flex-basis: 100%;
    }
  }
  @container (max-width: 220px) {
    .row > .pic,
    .row > .ipic {
      display: none;
    }
  }
`;

/** Drinks as a list or as tiles, as Tonight and A menu have them. */
export const listStyles = css`
  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
    gap: 12px;
  }
  .tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 12px 8px;
    text-align: center;
    color: inherit;
    text-decoration: none;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
  }
  .tile .what {
    width: 100%;
  }
  .tile .pic {
    width: 100%;
    text-align: center;
  }
  .tile swizzle-photo,
  .tile .glass {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
  }
  .row .pic {
    min-width: 56px;
    text-align: center;
  }
  .row swizzle-photo {
    width: 56px;
    height: 56px;
  }
`;

// --- Its settings form ---------------------------------------------------------------------

export abstract class SwizzleCardEditor<C extends CardConfig> extends OnHome<C> {
  protected abstract fields(home: Home): TemplateResult;
  /** Whether the card is for one bar or another. */
  protected atBars = true;

  /** An option at its default is left out, so the card's YAML stays short. */
  protected change(key: keyof C & string, value: unknown) {
    const config = { ...this._config, [key]: value } as Record<string, unknown>;
    if (value === undefined || value === "") delete config[key];
    this._config = config as unknown as C;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  protected check(key: keyof C & string, label: Key, usual = true) {
    return html`<label class="check">
      <input type="checkbox" .checked=${(this._config![key] as boolean | undefined) ?? usual}
        @change=${(ev: Event) => {
          const value = (ev.target as HTMLInputElement).checked;
          this.change(key, value === usual ? undefined : value);
        }} />
      <span>${t(label)}</span>
    </label>`;
  }

  /** The first option is what an unset one means. One that is set to something else is shown as such. */
  protected select(key: keyof C & string, label: Key, options: [string, string][]) {
    const value = (this._config![key] as string | undefined) ?? "";
    const all = options.some(([one]) => one === value) ? options : [...options, [value, t("card.gone")] as [string, string]];
    return html`<label>${t(label)}
      <select @change=${(ev: Event) => this.change(key, (ev.target as HTMLSelectElement).value)}>
        ${all.map(([one, name]) => html`<option value=${one} ?selected=${one === value}>${name}</option>`)}
      </select>
    </label>`;
  }

  /** The fields of `FilterConfig`, for a card that has them. */
  protected filters({ book, data }: Home) {
    const key = (name: keyof FilterConfig) => name as keyof C & string;
    const { collection } = this._config as FilterConfig;
    return html`
      ${this.select(key("occasion"), "drinks.occasion", [["", t("drinks.allOccasions")], ...book.lists.occasions.map((one): [string, string] => [one, t(`occasion.${one}` as Key)])])}
      ${data.collections.length || collection ? this.select(key("collection"), "collections.one", [["", t("collections.any")], ...collectionsOf(data).map((one): [string, string] => [one.id, one.name])]) : nothing}
      ${this.check(key("alcohol_free"), "card.onlyFree", false)}
      ${this.check(key("favourites"), "card.onlyFavourites", false)}
    `;
  }

  protected rows(key: keyof C & string) {
    return html`<label>${t("card.rows")}
      <input type="number" inputmode="numeric" min="1" max="200" .value=${String(this._config![key] ?? "")} @change=${(ev: Event) => {
        const typed = Math.floor(Number((ev.target as HTMLInputElement).value));
        this.change(key, typed > 0 ? typed : undefined);
      }} />
      <span class="hint">${t("card.rowsHint")}</span>
    </label>`;
  }

  render() {
    const { home, _config: config } = this;
    if (!config) return nothing;
    if (!home || this.problem) return html`<p class="hint">${this.problem || t("common.loading")}</p>`;
    const bars = home.data.bars.map((bar): [string, string] => [bar.id, bar.away ? `${bar.name} (${t("settings.away").toLocaleLowerCase(language())})` : bar.name]);
    return html`
      ${this.fields(home)}
      ${this.atBars && (bars.length > 1 || config.bar) ? this.select("bar", "card.bar", [["", t("tonight.all")], ...bars]) : nothing}
      ${this.check("large", "card.large", false)}
      <label>${t("card.title")}
        <input type="text" maxlength="80" .value=${config.title ?? ""} @input=${(ev: Event) => this.change("title", (ev.target as HTMLInputElement).value)} />
        <span class="hint">${t("card.titleHint")}</span>
      </label>
    `;
  }

  static styles: CSSResultGroup = css`
    :host {
      display: block;
    }
    label {
      display: block;
      margin-bottom: 16px;
      font-size: 14px;
      color: var(--secondary-text-color);
    }
    input:not([type="checkbox"]),
    select {
      display: block;
      width: 100%;
      box-sizing: border-box;
      min-height: 44px;
      margin-top: 4px;
      padding: 8px 10px;
      font: inherit;
      font-size: 16px;
      color: var(--primary-text-color);
      background: var(--input-fill-color, var(--secondary-background-color));
      border: 1px solid var(--divider-color);
      border-radius: 8px;
    }
    .check {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 32px;
      margin-bottom: 8px;
      color: var(--primary-text-color);
    }
    .check input {
      width: 20px;
      height: 20px;
      margin: 0;
      accent-color: var(--primary-color);
    }
    .hint {
      display: block;
      margin-top: 4px;
      font-size: 13px;
      color: var(--secondary-text-color);
    }
  `;
}

/** Offer a card in Home Assistant's card picker, which asks for its name when it opens. */
export function offer(type: string, name: Key, description: Key): void {
  const list = ((window as unknown as { customCards?: object[] }).customCards ??= []);
  if (list.some((one) => (one as { type?: string }).type === type)) return;
  list.push({
    type,
    get name() {
      return t(name);
    },
    get description() {
      return t(description);
    },
    preview: true,
    documentationURL: "https://github.com/viktr68/ha-swizzle#dashboard-cards",
  });
}
