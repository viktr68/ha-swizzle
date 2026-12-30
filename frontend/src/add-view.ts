// Adding things to a bar: search or browse, one tap each, so a real bar is entered in minutes.

import { LitElement, html, css, nothing } from "lit";
import { api, type Item } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { rememberedBar } from "./device.ts";
import { t, type Key } from "./i18n/index.ts";
import { chosen, flavouredField, ingredientOptions } from "./ingredient-select";
import { ALL, fold, inUse, itemName, pickBar, stock, type Ingredient } from "./model";
import { openPage, toPath } from "./nav";
import { shared } from "./styles";

/** Drop-down value for "shared by all bars". */
const SHARED = "shared";

class AddView extends LitElement {
  static properties = { app: { attribute: false }, _to: { state: true }, _query: { state: true }, _own: { state: true }, _under: { state: true }, _busy: { state: true } };
  app!: App;
  _to = "";
  _query = "";
  /** The form for an ingredient of the user's own is open. */
  _own = false;
  /** What it is closest to, as picked in that form. */
  _under = "";
  /** Ingredients on their way to the server, so an impatient tap adds one, not two. */
  _busy = new Set<string>();

  protected willUpdate() {
    if (this._to) return;
    const bar = pickBar(this.app.data, rememberedBar());
    this._to = bar === ALL ? inUse(this.app.data)[0].id : bar;
  }

  private get barId(): string | null {
    return this._to === SHARED ? null : this._to;
  }

  render() {
    const { data, catalog } = this.app;
    const typed = this._query.trim();
    const found = catalog.search(typed);
    const bars = data.bars.filter((bar) => !bar.away || bar.id === this._to);
    return html`
      <div class="card">
        <h2>${t("add.title")}</h2>
        ${data.bars.length > 1
          ? html`<label>${t("add.to")}
              <select @change=${(ev: Event) => (this._to = (ev.target as HTMLSelectElement).value)}>
                ${bars.map((bar) => html`<option value=${bar.id} ?selected=${bar.id === this._to}>${bar.name}</option>`)}
                <option value=${SHARED} ?selected=${this._to === SHARED}>${t("common.shared")}</option>
              </select>
            </label>`
          : nothing}
        <input
          type="search"
          autocomplete="off"
          aria-label=${t("add.search")}
          placeholder=${t("add.search")}
          .value=${this._query}
          @input=${(ev: Event) => {
            this._query = (ev.target as HTMLInputElement).value;
            this._own = false;
          }}
        />
      </div>
      ${typed
        ? html`
            ${found.length
              ? html`<div class="card list">${found.map(({ one, alias }) => this.row(one, 0, [...catalog.above(one.id), ...(alias ? [one.name] : [])].join(" › "), alias))}</div>`
              : html`<p class="muted none">${t("add.noMatch")}</p>`}
            ${this._own
              ? this.ownForm(typed)
              : found.some(({ one, alias }) => fold(alias ?? one.name) === fold(typed))
                ? nothing
                : html`<button class="own" @click=${() => ((this._own = true), (this._under = ""))}><ha-icon icon="mdi:plus"></ha-icon>${t("add.own", { name: typed })}</button>`}
          `
        : catalog.kinds.map(
            (kind) => html`<details class="card list">
              <summary>${t(`kind.${kind}` as Key)}</summary>
              ${catalog.tree(kind).map(({ one, depth }) => this.row(one, depth))}
            </details>`,
          )}
    `;
  }

  private there(one: Ingredient): Item[] {
    return this.app.data.items.filter((item) => item.ingredient_id === one.id && item.bar_id === this.barId);
  }

  private row(one: Ingredient, depth: number, above = "", alias?: string) {
    const name = alias ?? one.name;
    const there = this.there(one);
    return html`<div class="row" style=${`padding-inline-start: ${16 + depth * 20}px`}>
      <div class="what">
        <span>${name}</span>
        ${above || one.staple ? html`<span class="muted">${[above, one.staple ? t("add.staple") : ""].filter(Boolean).join(" · ")}</span>` : nothing}
        ${there.map((item) => {
          const path = toPath("bar", "item", item.id);
          return html`<button class="there" @click=${() => openPage(path)}>
            ${item.status === "out" ? t("add.thereOut") : html`✓ ${item.label ? itemName(item, this.app.catalog) : t("add.there")}`} · ${t("add.details")}
          </button>`;
        })}
      </div>
      <button class="plus" aria-label=${t("add.addOne", { name })} ?disabled=${this._busy.has(one.id)} @click=${() => this.add(one, alias)}>
        <ha-icon icon="mdi:plus"></ha-icon>
      </button>
    </div>`;
  }

  /** `alias`: the name on the bottle it was found by, which becomes the item's label. */
  private async add(one: Ingredient, alias?: string) {
    const { hass, run, say } = this.app;
    this._busy = new Set(this._busy).add(one.id);
    // Bought again: what ran out goes back to have, with what is known about it.
    const there = this.there(one).filter((item) => !alias || item.label === alias);
    const again = there.length === 1 && there[0].status === "out" ? there[0] : undefined;
    const item = await run(again ? api.setStatus(hass, again.id, "have") : api.addItem(hass, { ingredient_id: one.id, bar_id: this.barId, ...(alias && { label: alias }) }));
    this._busy = new Set([...this._busy].filter((id) => id !== one.id));
    if (!item) return;
    say(t("add.added", { name: alias ?? one.name }), () => {
      if (!again) void run(api.deleteItem(hass, item.id));
      else void run(api.saveItem(hass, item.id, stock(again)));
    });
  }

  private ownForm(typed: string) {
    return html`<form class="card" @submit=${this.addOwn}>
      <label>${t("add.ownName")}<input name="name" required maxlength="80" .value=${typed} /></label>
      <label>${t("add.ownUnder")}
        <select name="under" required @change=${(ev: Event) => (this._under = (ev.target as HTMLSelectElement).value)}>${ingredientOptions(this.app.catalog, "", true)}</select>
        <span class="hint">${t("add.ownHint")}</span>
      </label>
      ${flavouredField(this.app.catalog, this._under)}
      <div class="actions">
        <button class="primary">${t("bar.add")}</button>
        <button type="button" @click=${() => (this._own = false)}>${t("common.cancel")}</button>
      </div>
    </form>`;
  }

  private async addOwn(ev: SubmitEvent) {
    ev.preventDefault();
    const form = new FormData(ev.target as HTMLFormElement);
    const { hass, run, say } = this.app;
    const name = String(form.get("name")).trim();
    const made = await run(api.saveIngredient(hass, { name, ...chosen(String(form.get("under"))), flavoured: form.has("flavoured") }));
    if (!made) return;
    const item = await run(api.addItem(hass, { ingredient_id: made.id, bar_id: this.barId }));
    this._own = false;
    if (item) {
      this._query = "";
      say(t("add.added", { name }));
    }
  }

  protected firstUpdated() {
    // On a phone the keyboard would cover the list to browse; with a mouse, typing at once is quicker.
    if (matchMedia("(pointer: fine)").matches) this.renderRoot.querySelector("input")?.focus();
  }

  static styles = [
    shared,
    css`
      h2 {
        margin-bottom: 12px;
      }
      .list {
        padding: 0;
        overflow: hidden;
      }
      summary {
        padding: 0 16px;
        line-height: 48px;
        font-weight: 500;
        cursor: pointer;
      }
      summary:focus-visible {
        outline-offset: -2px;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 4px 12px 4px 16px;
        min-height: 48px;
        border-top: 1px solid var(--divider-color);
      }
      .list > .row:first-child {
        border-top: 0;
      }
      .what {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        overflow-wrap: anywhere;
      }
      .there {
        min-height: 32px;
        padding: 0;
        border: 0;
        border-radius: 4px;
        font-size: 13px;
        text-align: start;
      }
      .plus {
        flex: none;
        width: 44px;
        min-height: 44px;
        padding: 0;
        border-radius: 50%;
      }
      .none {
        margin: 0 4px 12px;
      }
      .own {
        margin-bottom: 12px;
      }
    `,
  ];
}
define("swizzle-add-view", AddView);
