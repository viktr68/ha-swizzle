// The Drinks tab (SPEC §7): every drink, with search and filters.

import { LitElement, html, css, nothing } from "lit";
import type { App } from "./app";
import { define } from "./define";
import { rememberedBar } from "./device.ts";
import { drinkRow, filterFields, listStyles, NO_FILTERS, stateStyles } from "./drink-parts";
import { t } from "./i18n/index.ts";
import { follow, toPath } from "./nav";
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

  render() {
    const { book, canEdit, ready } = this.app;
    const { typed, ...filters } = this._find;
    const found = book.search(typed, filters);
    const choice = ready.pick(rememberedBar());
    const hidden = book.drinks.filter((drink) => drink.hidden);
    const add = toPath("drinks", "add");
    return html`
      <div class="card find">
        <input type="search" autocomplete="off" aria-label=${t("drinks.search")} placeholder=${t("drinks.search")} .value=${typed}
          @input=${(ev: Event) => this.set({ typed: (ev.target as HTMLInputElement).value })} />
        ${filterFields(this.app, filters, (change) => this.set(change))}
      </div>
      <div class="tools">
        <span class="muted" role="status">${found.length ? t("drinks.found", { count: found.length }) : t("drinks.noMatch")}</span>
        ${canEdit ? html`<a class="button primary" href=${add} @click=${(ev: MouseEvent) => follow(ev, add)}><ha-icon icon="mdi:plus"></ha-icon>${t("drinks.add")}</a>` : nothing}
      </div>
      ${found.length ? html`<div class="card list">${found.map(({ drink, version }) => drinkRow(this.app, drink, choice, { only: version }))}</div>` : nothing}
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
        justify-content: space-between;
        gap: 8px;
        margin: 0 4px 12px;
      }
    `,
  ];
}
define("swizzle-drinks-view", DrinksView);
