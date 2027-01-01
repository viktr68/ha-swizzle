// What one purchase would open up, the best first (SPEC §5): in Tonight as "Missing one ingredient", and in Shopping.

import { LitElement, css, html, nothing } from "lit";
import type { App } from "./app";
import { define } from "./define";
import { openVersion, wantMark, stateStyles } from "./drink-parts";
import { IN_LIST } from "./glass-view";
import { language, t } from "./i18n/index.ts";
import { ingredientPic, picStyles } from "./ingredient-pic";
import { itemName } from "./model";
import { follow, ingredientPath, toPath } from "./nav";
import { addToList, hasList } from "./shopping-list";
import { haveLink } from "./recipe-parts";
import { shared } from "./styles";

/** As many as are shown at first. */
const FIRST = 6;

class BuyNext extends LitElement {
  static properties = { app: { attribute: false }, only: { attribute: false }, _all: { state: true } };
  app!: App;
  /** The versions to keep to, by id, when there is a filter. */
  only?: Set<string>;
  _all = false;

  render() {
    const { ready, book, canEdit, catalog, data, hass } = this.app;
    const found = ready.matches.buy_next
      .map((one) => ({ ...one, versions: one.versions.map((id) => book.version(id)!).filter((version) => !this.only || this.only.has(version.id))
        .sort((a, b) => ready.versionName(a).localeCompare(ready.versionName(b), language())) }))
      .filter((one) => one.versions.length);
    if (!found.length) return html`<div class="card"><p class="muted">${t("shopping.nextNone")}</p></div>`;
    const shown = this._all ? found : found.slice(0, FIRST);
    return html`<div class="card list">
      ${shown.map(({ ingredient_id, versions, wanted, away }) => {
        const put = away[0];
        const item = put && data.items.find((one) => one.id === put.item_id);
        const about = ingredientPath(ingredient_id);
        return html`<div class="one">
          <a class="tap" href=${about} aria-hidden="true" tabindex="-1" @click=${(ev: MouseEvent) => follow(ev, about)}>${ingredientPic(hass, catalog, ingredient_id, IN_LIST)}</a>
          <div class="what">
            <a class="name" href=${about} @click=${(ev: MouseEvent) => follow(ev, about)}>${catalog.name(ingredient_id)}</a>
            ${hasList(this.app)
              ? html`<button class="icon" title=${t("shopping.add")} aria-label=${`${t("shopping.add")}: ${catalog.name(ingredient_id)}`} @click=${() => addToList(this.app, { ingredient_ids: [ingredient_id] })}><ha-icon icon="mdi:cart-plus"></ha-icon></button>`
              : nothing}
            <span class="muted">${t("shopping.opens", { count: versions.length })}</span>
            <span class="drinks">${versions.map((version, i) => {
              const path = toPath("drinks", "drink", version.drink_id);
              return html`${i ? ", " : ""}<a href=${path} @click=${(ev: MouseEvent) => (openVersion(version), follow(ev, path))}>${ready.versionName(version)}</a>`;
            })}</span>
            ${versions.some((version) => wanted.includes(version.drink_id)) ? wantMark() : nothing}
            ${item ? html`<span class="muted">${t("shopping.away", { bar: data.bars.find((bar) => bar.id === put.bar_id)?.name })}${item.label ? ` (${itemName(item, catalog)})` : ""}</span>` : nothing}
            ${canEdit ? html`<span>${haveLink(ingredient_id, catalog.name(ingredient_id))}</span>` : nothing}
          </div>
        </div>`;
      })}
      ${shown.length < found.length ? html`<button class="more" @click=${() => (this._all = true)}>${t("shopping.all", { count: found.length })}</button>` : nothing}
    </div>`;
  }

  static styles = [
    shared,
    stateStyles,
    picStyles,
    css`
      .list {
        padding: 0;
        overflow: hidden;
      }
      p {
        margin: 0;
      }
      .one {
        position: relative;
        display: flex;
        gap: 12px;
        padding: 10px 16px 10px 12px;
      }
      .what {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        overflow-wrap: anywhere;
      }
      .one + .one {
        border-top: 1px solid var(--divider-color);
      }
      .name {
        font-weight: 500;
      }
      .one:has(.icon) {
        padding-right: 72px;
      }
      .icon {
        position: absolute;
        top: 8px;
        right: 12px;
        width: 44px;
        min-height: 44px;
        padding: 0;
        border-radius: 50%;
      }
      .what a:not(.pill) {
        color: var(--primary-color);
        display: inline-block;
        padding: 4px 0;
      }
      .what a.name {
        padding: 0;
        color: inherit;
        text-decoration: none;
      }
      .more {
        width: 100%;
        border: 0;
        border-top: 1px solid var(--divider-color);
        border-radius: 0;
        min-height: 48px;
      }
    `,
  ];
}
define("swizzle-buy-next", BuyNext);
