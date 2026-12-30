// The Drinks tab (SPEC §7): every drink, with search and filters.

import { LitElement, html, css, nothing } from "lit";
import type { App } from "./app";
import { define } from "./define";
import { drawGlass } from "./glass-view";
import { language, t, type Key } from "./i18n/index.ts";
import { byName } from "./model";
import { follow, toPath } from "./nav";
import type { Drink } from "./recipes";
import { shared } from "./styles";

/** What was searched for, kept while a drink is open, so back returns to the same list. */
const last = { typed: "", family: "", spirit: "" };

class DrinksView extends LitElement {
  static properties = { app: { attribute: false }, _find: { state: true } };
  app!: App;
  _find = { ...last };

  private set(change: Partial<typeof last>) {
    this._find = Object.assign(last, change);
    this.requestUpdate();
  }

  render() {
    const { book, canEdit } = this.app;
    const { typed, family, spirit } = this._find;
    const found = book.search(typed, { family, spirit });
    const hidden = book.drinks.filter((drink) => drink.hidden);
    const shown = book.drinks.filter((drink) => !drink.hidden);
    const spirits = [...new Set(shown.flatMap((drink) => book.spirits(drink)))].sort(byName);
    const families = book.lists.families.filter((one) => shown.some((drink) => drink.families.includes(one)));
    const add = toPath("drinks", "add");
    return html`
      <div class="card find">
        <input type="search" autocomplete="off" aria-label=${t("drinks.search")} placeholder=${t("drinks.search")} .value=${typed}
          @input=${(ev: Event) => this.set({ typed: (ev.target as HTMLInputElement).value })} />
        <div class="pair">
          <select aria-label=${t("drinks.family")} @change=${(ev: Event) => this.set({ family: (ev.target as HTMLSelectElement).value })}>
            <option value="">${t("drinks.allFamilies")}</option>
            ${families.map((one) => html`<option value=${one} ?selected=${one === family}>${t(`family.${one}` as Key)}</option>`)}
          </select>
          <select aria-label=${t("drinks.spirit")} @change=${(ev: Event) => this.set({ spirit: (ev.target as HTMLSelectElement).value })}>
            <option value="">${t("drinks.allSpirits")}</option>
            ${spirits.map((one) => html`<option value=${one.id} ?selected=${one.id === spirit}>${one.name}</option>`)}
          </select>
        </div>
      </div>
      <div class="tools">
        <span class="muted" role="status">${found.length ? t("drinks.found", { count: found.length }) : t("drinks.noMatch")}</span>
        ${canEdit ? html`<a class="button primary" href=${add} @click=${(ev: MouseEvent) => follow(ev, add)}><ha-icon icon="mdi:plus"></ha-icon>${t("drinks.add")}</a>` : nothing}
      </div>
      ${found.length ? html`<div class="card list">${found.map((drink) => this.row(drink))}</div>` : nothing}
      ${hidden.length
        ? html`<details class="card list">
            <summary>${t("drinks.hidden", { count: hidden.length })}</summary>
            ${hidden.map((drink) => this.row(drink))}
          </details>`
        : nothing}
    `;
  }

  private row(drink: Drink) {
    const { catalog } = this.app;
    const path = toPath("drinks", "drink", drink.id);
    const inside = drink.house.lines.map((line) => catalog.inline(line.ingredient_id));
    const about = inside.join(", ");
    return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
      <span class="pic">${drawGlass(drink.house.glass, 56)}</span>
      <span class="what">
        <span>${drink.name}</span>
        <span class="muted">${about.charAt(0).toLocaleUpperCase(language()) + about.slice(1)}</span>
        ${drink.versions.length > 1 ? html`<span class="muted">${t("drinks.versions", { count: drink.versions.length })}</span>` : nothing}
      </span>
    </a>`;
  }

  static styles = [
    shared,
    css`
      .find {
        padding-bottom: 12px;
      }
      .find input,
      .find select {
        margin: 0 0 4px;
      }
      .find .pair {
        margin-top: 8px;
        row-gap: 4px;
      }
      .tools {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin: 0 4px 12px;
      }
      .list {
        padding: 0;
        overflow: hidden;
      }
      summary {
        padding: 0 16px;
        line-height: 48px;
        cursor: pointer;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 16px 8px 12px;
        min-height: 56px;
        color: inherit;
        text-decoration: none;
      }
      .row + .row {
        border-top: 1px solid var(--divider-color);
      }
      .row:focus-visible {
        outline-offset: -2px;
      }
      .pic {
        flex: none;
        line-height: 0;
        color: var(--secondary-text-color);
      }
      .what {
        min-width: 0;
        display: flex;
        flex-direction: column;
        overflow-wrap: anywhere;
      }
      .what .muted {
        font-size: 13px;
      }
    `,
  ];
}
define("swizzle-drinks-view", DrinksView);
