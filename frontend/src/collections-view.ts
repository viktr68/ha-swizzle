// The household's collections of drinks (SPEC §4, §7): a page below Drinks.

import { LitElement, css, html, nothing } from "lit";
import type { Collection } from "./api";
import type { App } from "./app";
import { collectionsOf, drinksIn } from "./collections.ts";
import { define } from "./define";
import { rememberedBar } from "./device.ts";
import { listStyles } from "./drink-parts";
import { t } from "./i18n/index.ts";
import { follow, toPath } from "./nav";
import { shared } from "./styles";

/** "3 of 8 can be made now", or that there is nothing in it. */
export function readyText({ book, ready }: App, collection: Collection, choice: string): string {
  const drinks = drinksIn(collection.drink_ids, book);
  const n = drinks.filter((drink) => ready.drink(drink, choice).match.state !== "short").length;
  return drinks.length ? t("menus.makeable", { n, all: drinks.length }) : t("collections.empty");
}

class CollectionsView extends LitElement {
  static properties = { app: { attribute: false } };
  app!: App;

  render() {
    const { canEdit, data, ready } = this.app;
    const all = collectionsOf(data);
    const choice = ready.pick(rememberedBar());
    const add = toPath("drinks", "collection-edit", "new");
    return html`
      <h2>${t("collections.title")}</h2>
      <p class="muted">${t("collections.hint")}</p>
      ${all.length ? html`<div class="card list">${all.map((one) => this.row(one, choice))}</div>` : html`<div class="card"><p class="muted">${t("collections.none")}</p></div>`}
      ${canEdit ? html`<a class="button" href=${add} @click=${(ev: MouseEvent) => follow(ev, add)}><ha-icon icon="mdi:plus"></ha-icon>${t("collections.add")}</a>` : nothing}
    `;
  }

  private row(collection: Collection, choice: string) {
    const path = toPath("drinks", "collection", collection.id);
    return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
      <span class="what"><span>${collection.name}</span><span class="muted">${readyText(this.app, collection, choice)}</span></span>
    </a>`;
  }

  static styles = [
    shared,
    listStyles,
    css`
      h2 {
        margin: 8px 4px 4px;
      }
      p {
        margin: 0 4px 12px;
      }
      .card p {
        margin: 0;
      }
      .row {
        padding-inline-start: 16px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-collections-view", CollectionsView);
