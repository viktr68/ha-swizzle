// A collection's page (SPEC §7): its drinks, which of them can be made now, and a search to add more.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { api, type Collection } from "./api";
import type { App } from "./app";
import { drinksIn } from "./collections.ts";
import { readyText } from "./collections-view";
import { define } from "./define";
import "./delete-button";
import { rememberBar, rememberedBar } from "./device.ts";
import { drinkRow, listStyles, NO_FILTERS, stateStyles } from "./drink-parts";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { ALL } from "./model";
import { follow, leavePage, toPath } from "./nav";
import { picture } from "./photo";
import type { Drink } from "./recipes";
import { shared } from "./styles";

/** How many are offered while typing. */
const MOST = 12;

class CollectionView extends LitElement {
  static properties = { app: { attribute: false }, collectionId: { attribute: false }, _query: { state: true } };
  app!: App;
  collectionId = "";
  _query = "";

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("collectionId")) this._query = "";
  }

  render() {
    const { book, canEdit, data, ready } = this.app;
    const collection = data.collections.find((one) => one.id === this.collectionId);
    if (!collection) return html`<div class="card"><p class="muted">${t("collections.gone")}</p></div>`;
    const choice = ready.pick(rememberedBar());
    const drinks = drinksIn(collection.drink_ids, book);
    const [edit, menu] = [toPath("drinks", "collection-edit", collection.id), toPath("menus", "edit", "new", collection.id)];
    return html`
      ${ready.used.length > 1
        ? html`<div class="choices pick" role="group" aria-label=${t("tonight.which")}>
            ${ready.used.map((bar) => html`<button aria-pressed=${bar.id === choice} @click=${() => this.pick(bar.id)}><ha-icon .icon=${bar.icon}></ha-icon>${bar.name}</button>`)}
            <button aria-pressed=${choice === ALL} @click=${() => this.pick(ALL)}>${t("tonight.all")}</button>
          </div>`
        : nothing}
      <div class="card">
        <h2>${collection.name}</h2>
        <p class="muted">${readyText(this.app, collection, choice)}</p>
        ${collection.note ? html`<p class="notes">${collection.note}</p>` : nothing}
        ${canEdit
          ? html`<div class="actions">
              ${drinks.length ? html`<a class="button" href=${menu} @click=${(ev: MouseEvent) => follow(ev, menu)}><ha-icon icon="mdi:script-text-outline"></ha-icon>${t("collections.toMenu")}</a>` : nothing}
              <a class="button" href=${edit} @click=${(ev: MouseEvent) => follow(ev, edit)}><ha-icon icon="mdi:pencil"></ha-icon>${t("menus.edit")}</a>
            </div>`
          : nothing}
      </div>
      ${drinks.length ? html`<div class="card list">${drinks.map((drink) => drinkRow(this.app, drink, choice))}</div>` : nothing}
      ${canEdit
        ? html`<div class="card">
              <input type="search" autocomplete="off" aria-label=${t("collections.search")} placeholder=${t("collections.search")} .value=${this._query} @input=${(ev: Event) => (this._query = (ev.target as HTMLInputElement).value)} />
              ${this.found(collection)}
            </div>
            <div class="card">
              <swizzle-delete-button text=${t("collections.delete")} @confirmed=${() => this.delete(collection)}></swizzle-delete-button>
              <span class="hint">${t("collections.deleteHint")}</span>
            </div>`
        : nothing}
    `;
  }

  private pick(choice: string) {
    rememberBar(choice);
    this.requestUpdate();
  }

  private found(collection: Collection) {
    if (!this._query.trim()) return nothing;
    const { book, hass } = this.app;
    const hits = [...new Set(book.search(this._query, NO_FILTERS).map(({ drink }) => drink))].filter((drink) => !collection.drink_ids.includes(drink.id)).slice(0, MOST);
    if (!hits.length) return html`<p class="muted nothing">${t("menus.noMatch")}</p>`;
    return html`<div class="found">
      ${hits.map(
        (drink) => html`<div class="row">
          ${picture(hass, book.cover(drink), drink.house.glass, IN_LIST)}
          <span class="what"><span>${drink.name}</span></span>
          <button type="button" class="icon" aria-label=${t("menus.addOne", { name: drink.name })} @click=${() => putInCollection(this.app, collection, drink, true)}><ha-icon icon="mdi:plus"></ha-icon></button>
        </div>`,
      )}
    </div>`;
  }

  private async delete(collection: Collection) {
    const { hass, run, say } = this.app;
    if ((await run(api.deleteCollection(hass, collection.id))) === undefined) return;
    say(t("menus.deleted", { name: collection.name }));
    leavePage("drinks");
  }

  static styles = [
    shared,
    listStyles,
    stateStyles,
    css`
      .pick {
        margin-bottom: 12px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      h2 {
        overflow-wrap: anywhere;
      }
      p {
        margin: 0 0 12px;
      }
      .nothing {
        margin: 12px 0 0;
      }
      .notes {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      input[type="search"] {
        margin: 0;
      }
      .found {
        margin: 8px -16px -8px;
      }
      .found .row {
        padding-inline-end: 4px;
      }
      .icon {
        flex: none;
        width: 40px;
        padding: 0;
        border: 0;
      }
      .hint {
        margin-top: 8px;
      }
    `,
  ];
}
define("swizzle-collection-view", CollectionView);

/** Put a drink in a collection or take it out, and say so. */
export async function putInCollection({ hass, run, say }: App, { id, name }: Collection, drink: Drink, inside: boolean): Promise<void> {
  if (await run(api.putInCollection(hass, id, drink.id, inside))) say(t(inside ? "collections.added" : "collections.removed", { name: drink.name, collection: name }));
}
