// Finding something for a menu or for an evening that is prepared: by what is typed, and by the filters of Drinks.

import { LitElement, css, html, nothing } from "lit";
import type { App } from "./app";
import { define } from "./define";
import { filterFields, listStyles, NO_FILTERS, stateLine, stateStyles, type Filters } from "./drink-parts";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { entryOf, onMenu, WATER, type OnMenu } from "./menus";
import { ALL, closest, finder } from "./model";
import { picture } from "./photo";
import { shared } from "./styles";

/** How many are offered at first. */
const MOST = 12;

/** Fires "picked", with the entry. */
class Picker extends LitElement {
  static properties = { app: { attribute: false }, has: { attribute: false }, choice: { attribute: false }, kinds: { attribute: false }, _query: { state: true }, _filters: { state: true }, _most: { state: true } };
  app!: App;
  /** What is picked already, by the id of what it is. */
  has = new Set<string>();
  /** The bar it is for: how ready a drink is there is said with it. */
  choice = ALL;
  /** Beers, wines and soft drinks that aren't in the bar can be picked too, by their kind. */
  kinds = false;
  _query = "";
  _filters: Filters = { ...NO_FILTERS };
  _most = MOST;

  render() {
    const label = t(this.kinds ? "plan.search" : "menus.search");
    const filtered = Object.values(this._filters).some(Boolean);
    return html`
      <input type="search" autocomplete="off" aria-label=${label} placeholder=${label} .value=${this._query}
        @input=${(ev: Event) => ((this._query = (ev.target as HTMLInputElement).value), (this._most = MOST))} />
      <details>
        <summary>${t("tonight.filter")}</summary>
        ${filterFields(this.app, this._filters, (change) => ((this._filters = { ...this._filters, ...change }), (this._most = MOST)))}
      </details>
      ${this._query.trim() || filtered ? this.found(filtered) : nothing}
    `;
  }

  /** Drinks, and what is served as it is when no filter asks for a kind of drink. */
  private found(filtered: boolean) {
    const typed = this._query.trim();
    const { app, has } = this;
    const drinks = app.book.search(typed, this._filters).map(({ drink, version }) => version ?? drink.house).filter((version) => !has.has(version.id));
    const others = typed && !filtered ? this.served(typed) : [];
    if (!drinks.length && !others.length) return html`<p class="muted">${t("menus.noMatch")}</p>`;
    // A kind of drink that was named goes before the drinks it is in: "tonic".
    const shown = drinks.slice(0, this._most).map((version) => onMenu(app, entryOf("version_id", version.id), this.choice)!);
    return html`<div class="found">
        ${[...others.filter((one) => one.kind), ...shown, ...others.filter((one) => !one.kind)].map((one) => this.row(one))}
      </div>
      ${drinks.length > this._most ? html`<button type="button" class="more" @click=${() => (this._most += MOST)}>${t("log.more")}</button>` : nothing}`;
  }

  private served(typed: string): OnMenu[] {
    const { app, has } = this;
    const { catalog, data } = app;
    const find = finder(typed);
    const seen = new Set<string>();
    const items = data.items
      .filter((item) => item.serve && !has.has(item.id))
      .flatMap((item) => {
        const one = onMenu(app, entryOf("item_id", item.id), ALL)!;
        const rank = closest(find, [one.name, catalog.name(item.ingredient_id), item.producer ?? ""]);
        // The same beer at two bars is one thing to a guest.
        const what = JSON.stringify([item.ingredient_id, one.name, item.producer]);
        if (rank === undefined || seen.has(what)) return [];
        seen.add(what);
        return [{ one, rank }];
      })
      .sort((a, b) => a.rank - b.rank)
      .map(({ one }) => one);
    const water = !has.has(WATER) && find(t("served.tapWater")) !== undefined ? [onMenu(app, entryOf("ingredient_id", WATER), ALL)!] : [];
    const kinds = this.kinds
      ? catalog
          .search(typed)
          .filter(({ one }) => one.id !== WATER && !has.has(one.id) && catalog.served(one.id))
          .slice(0, 4)
          .map(({ one }) => onMenu(app, entryOf("ingredient_id", one.id), this.choice)!)
      : [];
    return [...kinds, ...items, ...water];
  }

  private row(one: OnMenu) {
    const { catalog, hass } = this.app;
    const about = one.kind ? t("plan.anyKind") : one.item?.label ? catalog.name(one.item.ingredient_id) : "";
    return html`<div class="row">
      ${picture(hass, one.photo, one.glass, IN_LIST)}
      <span class="what"><span>${one.name}</span>${about ? html`<span class="muted">${about}</span>` : nothing}${one.found ? stateLine(this.app, one.found, this.choice) : nothing}</span>
      <button type="button" class="icon" aria-label=${t("menus.addOne", { name: one.name })} @click=${() => this.dispatchEvent(new CustomEvent("picked", { detail: one.entry }))}><ha-icon icon="mdi:plus"></ha-icon></button>
    </div>`;
  }

  static styles = [
    shared,
    listStyles,
    stateStyles,
    css`
      summary {
        min-height: 40px;
        line-height: 40px;
        font-size: 14px;
        color: var(--secondary-text-color);
        cursor: pointer;
      }
      .found {
        margin: 8px -16px 0;
      }
      .row {
        padding-inline-end: 4px;
      }
      .icon {
        flex: none;
        width: 40px;
        padding: 0;
        border: 0;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .more {
        margin-top: 8px;
      }
      p {
        margin: 8px 0 0;
      }
    `,
  ];
}
define("swizzle-picker", Picker);
