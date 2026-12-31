// What was ticked off on the household's to-do list (SPEC §8a), at the top of Shopping: what is back in the bar
// because of it, with a way back, and what Swizzle has to ask about.

import { LitElement, css, html, nothing } from "lit";
import { api, type Bought } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { ingredientPic, itemPic, picStyles } from "./ingredient-pic";
import { itemName } from "./model";
import { follow, ingredientPath, toPath } from "./nav";
import { markBought } from "./shopping-list";
import { shared } from "./styles";

class BoughtList extends LitElement {
  static properties = { app: { attribute: false } };
  app!: App;

  render() {
    const { data, canEdit } = this.app;
    // Who may only look is told what is back, and not asked.
    const rows = data.bought.filter((one) => canEdit || one.item_id);
    if (!rows.length) return nothing;
    return html`<h2>${t("shopping.ticked")}</h2>
      <div class="card list">${rows.map((one) => (one.item_id ? this.back(one, one.item_id) : one.ingredient_id ? this.offer(one, one.ingredient_id) : this.ask(one)))}</div>`;
  }

  private bar(id: string | null) {
    return this.app.data.bars.find((one) => one.id === id)?.name ?? t("common.shared");
  }

  private item(id: string) {
    return this.app.data.items.find((one) => one.id === id)!;
  }

  private back(one: Bought, item_id: string) {
    const { hass, data, catalog, canEdit, run } = this.app;
    const item = this.item(item_id);
    const name = itemName(item, catalog);
    const path = toPath("bar", "item", item.id);
    return html`<div class="row">
      <a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
        ${itemPic(hass, catalog, item, IN_LIST)}
        <span class="what"><span>${name}</span><span class="muted">${t("shopping.tickedBack")}${data.bars.length > 1 ? ` · ${this.bar(item.bar_id)}` : ""}</span></span>
      </a>
      ${canEdit ? html`<button aria-label=${`${t("common.undo")}: ${name}`} @click=${() => run(api.undoBought(hass, one.id))}>${t("common.undo")}</button>` : nothing}
    </div>`;
  }

  /** It was bought, but there is no bottle, bar or size to go by: the form for something new. */
  private offer(one: Bought, ingredient_id: string) {
    const { hass, catalog } = this.app;
    const name = catalog.name(ingredient_id);
    const [about, form] = [ingredientPath(ingredient_id), toPath("bar", "new", ingredient_id)];
    return html`<div class="row">
      <a href=${about} @click=${(ev: MouseEvent) => follow(ev, about)}>
        ${ingredientPic(hass, catalog, ingredient_id, IN_LIST)}
        <span class="what"><span>${name}</span><span class="muted">${t("shopping.tickedNew")}</span></span>
      </a>
      <a class="pill" href=${form} aria-label=${`${t("shopping.tickedAdd")}: ${name}`} @click=${(ev: MouseEvent) => follow(ev, form)}>${t("shopping.tickedAdd")}</a>
      ${this.dismiss(one, name)}
    </div>`;
  }

  /** Several items are written the same on the list. */
  private ask(one: Bought) {
    const { hass, catalog } = this.app;
    const items = one.which.map((id) => this.item(id));
    const name = itemName(items[0], catalog);
    return html`<div class="row">
      ${itemPic(hass, catalog, items[0], IN_LIST)}
      <span class="what">
        <span>${name}</span><span class="muted">${t("shopping.tickedWhich")}</span>
        <span class="which">${items.map((item) => html`<button aria-label=${`${t("shopping.bought")}: ${name}, ${this.bar(item.bar_id)}`} @click=${() => markBought(this.app, item)}>${this.bar(item.bar_id)}</button>`)}</span>
      </span>
      ${this.dismiss(one, name)}
    </div>`;
  }

  private dismiss(one: Bought, name: string) {
    const { hass, run } = this.app;
    return html`<button class="icon" title=${t("shopping.tickedDismiss")} aria-label=${`${t("shopping.tickedDismiss")}: ${name}`} @click=${() => run(api.dismissBought(hass, one.id))}><ha-icon icon="mdi:close"></ha-icon></button>`;
  }

  static styles = [
    shared,
    picStyles,
    css`
      h2 {
        margin: 4px 4px 8px;
      }
      .list {
        padding: 0;
        margin-bottom: 20px;
        overflow: hidden;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 6px 12px;
      }
      .row + .row {
        border-top: 1px solid var(--divider-color);
      }
      .row > a:not(.pill) {
        flex: 1;
        min-width: 0;
        min-height: 44px;
        display: flex;
        align-items: center;
        gap: 12px;
        color: inherit;
        text-decoration: none;
      }
      .what {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        overflow-wrap: anywhere;
      }
      .which {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding: 6px 0;
      }
      .muted {
        font-size: 13px;
      }
      .row > .pill,
      .row > button {
        flex: none;
      }
      .icon {
        width: 44px;
        min-height: 44px;
        padding: 0;
        border-radius: 50%;
      }
    `,
  ];
}
define("swizzle-bought", BoughtList);
