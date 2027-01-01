// The Drinks tab (SPEC §7): every drink, with search and filters.

import { LitElement, html, css, nothing } from "lit";
import { STATES } from "./api";
import type { App } from "./app";
import { isGone } from "./collections.ts";
import { define } from "./define";
import { rememberedBar } from "./device.ts";
import { drinkRow, filterFields, listStyles, NO_FILTERS, stateStyles } from "./drink-parts";
import { howtoPath } from "./howto-parts";
import { t } from "./i18n/index.ts";
import { follow, toPath } from "./nav";
import type { Hit } from "./recipes";
import { shared } from "./styles";

/** What was searched for, kept while a drink is open, so back returns to the same list. */
const last = { typed: "", ...NO_FILTERS };

class DrinksView extends LitElement {
  static properties = { app: { attribute: false }, _find: { state: true } };
  app!: App;
  _find = { ...last };

  private set(change: Partial<typeof last>) {
    this._find = Object.assign(last, change);
    this.requestUpdate();
  }

  protected willUpdate() {
    if (isGone(this._find.collection, this.app.data)) this._find = Object.assign(last, { collection: "" });
  }

  render() {
    const { book, canEdit, catalog, data, ready } = this.app;
    const { typed, ...filters } = this._find;
    const found = book.search(typed, filters);
    const choice = ready.pick(rememberedBar());
    // What can be made with it now goes first: that is what one asks when naming a bottle.
    const state = ({ version }: Hit) => STATES.indexOf(ready.version(version!.id, choice).match.state);
    const brands = book.withBrand(typed, filters, found).map(({ brand, hits }) => ({ brand, hits: hits.sort((a, b) => state(a) - state(b)) }));
    const row = ({ drink, version }: Hit) => drinkRow(this.app, drink, choice, { only: version });
    const count = new Set([...found, ...brands.flatMap(({ hits }) => hits)].map(({ drink, version }) => version?.id ?? drink.id)).size;
    const hidden = book.drinks.filter((drink) => drink.hidden);
    const add = toPath("drinks", "add");
    const collections = toPath("drinks", "collections");
    return html`
      <div class="card find">
        <input type="search" autocomplete="off" aria-label=${t("drinks.search")} placeholder=${t("drinks.search")} .value=${typed}
          @input=${(ev: Event) => this.set({ typed: (ev.target as HTMLInputElement).value })} />
        ${filterFields(this.app, filters, (change) => this.set(change))}
      </div>
      <div class="tools">
        <span class="muted" role="status">${count ? t("drinks.found", { count }) : t("drinks.noMatch")}</span>
        <a class="button" href=${howtoPath()} @click=${(ev: MouseEvent) => follow(ev, howtoPath())}><ha-icon icon="mdi:help-circle-outline"></ha-icon>${t("howto.title")}</a>
        ${canEdit || data.collections.length ? html`<a class="button" href=${collections} @click=${(ev: MouseEvent) => follow(ev, collections)}><ha-icon icon="mdi:bookmark-multiple-outline"></ha-icon>${t("collections.title")}</a>` : nothing}
        ${canEdit ? html`<a class="button primary" href=${add} @click=${(ev: MouseEvent) => follow(ev, add)}><ha-icon icon="mdi:plus"></ha-icon>${t("drinks.add")}</a>` : nothing}
      </div>
      ${found.length ? html`<div class="card list">${found.map(row)}</div>` : nothing}
      ${brands.map(
        ({ brand, hits }) => html`<h2>${t("drinks.with", { name: brand.name })} <span class="muted">${catalog.name(brand.ingredient_id)}</span></h2>
          <div class="card list">${hits.map(row)}</div>`,
      )}
      ${hidden.length
        ? html`<details class="card list">
            <summary>${t("drinks.hidden", { count: hidden.length })}</summary>
            ${hidden.map((drink) => drinkRow(this.app, drink, choice))}
          </details>`
        : nothing}
    `;
  }

  static styles = [
    shared,
    listStyles,
    stateStyles,
    css`
      .find {
        padding-bottom: 12px;
      }
      .find input,
      .find select {
        margin: 0 0 4px;
      }
      .find .filters {
        margin-top: 8px;
      }
      .tools {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        margin: 0 4px 12px;
      }
      .tools .muted {
        flex: 1;
      }
      .tools ha-icon {
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-drinks-view", DrinksView);
