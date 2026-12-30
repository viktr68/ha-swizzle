// The Shopping tab (SPEC §7): what is out, and what would open up the most, for all bars together.

import { LitElement, css, html, nothing } from "lit";
import { api, type Item } from "./api";
import type { App } from "./app";
import "./buy-next";
import { define } from "./define";
import { t } from "./i18n/index.ts";
import { itemName } from "./model";
import { follow, toPath } from "./nav";
import { shared } from "./styles";

class ShoppingView extends LitElement {
  static properties = { app: { attribute: false } };
  app!: App;

  render() {
    const { data, catalog, ready } = this.app;
    const item = (id: string) => data.items.find((one) => one.id === id)!;
    const out = ready.matches.out
      .map((one) => ({ item: item(one.item_id), elsewhere: one.elsewhere }))
      .sort((a, b) => itemName(a.item, catalog).localeCompare(itemName(b.item, catalog)));
    const bar = (id: string | null) => data.bars.find((one) => one.id === id)?.name;
    const several = ready.used.length > 1;
    return html`
      <h2>${t("shopping.out")}</h2>
      ${out.length
        ? html`<div class="card list">
            ${out.map(({ item: one, elsewhere }) => {
              const path = toPath("bar", "item", one.id);
              const about = [one.label ? catalog.name(one.ingredient_id) : "", several ? (bar(one.bar_id) ?? t("common.shared")) : ""].filter(Boolean);
              return html`<div class="row">
                <a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
                  <span>${itemName(one, catalog)}</span>
                  ${about.length ? html`<span class="muted">${about.join(" · ")}</span>` : nothing}
                  ${elsewhere.map(({ item_id, bar_id }) => {
                    const there = item(item_id);
                    const name = there.label ? itemName(there, catalog) : catalog.inline(there.ingredient_id);
                    return html`<span class="muted">${bar_id ? t("shopping.has", { bar: bar(bar_id), name }) : t("shopping.sharedHas", { name })}</span>`;
                  })}
                </a>
                ${this.app.canEdit ? html`<button aria-label=${`${t("shopping.bought")}: ${itemName(one, catalog)}`} @click=${() => this.bought(one)}>${t("shopping.bought")}</button>` : nothing}
              </div>`;
            })}
          </div>`
        : html`<div class="card"><p class="muted">${t("shopping.outNone")}</p></div>`}
      <h2>${t("shopping.next")}</h2>
      <p class="muted hint">${t("shopping.nextHint")}</p>
      <swizzle-buy-next .app=${this.app}></swizzle-buy-next>
    `;
  }

  /** Buying something is recorded by having it again (SPEC §8a). */
  private async bought(item: Item) {
    const { hass, catalog, run, say } = this.app;
    const { status, count, bought_on, opened_on, best_before } = item;
    if (!(await run(api.setStatus(hass, item.id, "have")))) return;
    say(t("shopping.boughtOne", { name: itemName(item, catalog) }), () => run(api.saveItem(hass, item.id, { status, count, bought_on, opened_on, best_before })));
  }

  static styles = [
    shared,
    css`
      h2 {
        margin: 20px 4px 8px;
      }
      h2:first-child {
        margin-top: 4px;
      }
      p {
        margin: 0;
      }
      .hint {
        margin: 0 4px 8px;
      }
      .list {
        padding: 0;
        overflow: hidden;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 6px 12px 6px 16px;
      }
      .row + .row {
        border-top: 1px solid var(--divider-color);
      }
      .row a {
        flex: 1;
        min-width: 0;
        min-height: 44px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        color: inherit;
        text-decoration: none;
        overflow-wrap: anywhere;
      }
      .row .muted {
        font-size: 13px;
      }
    `,
  ];
}
define("swizzle-shopping-view", ShoppingView);
