// Finding an ingredient for a line of a recipe, or making one of the household's own on the way. Fires "picked" with
// the ingredient, and "closed" when none is wanted after all.

import { LitElement, css, html, nothing } from "lit";
import { api } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { t } from "./i18n/index.ts";
import { chosen, ingredientOptions } from "./ingredient-select";
import { fold, type Ingredient } from "./model";
import { recipeStyles, shared } from "./styles";

export type Picked = Pick<Ingredient, "id" | "kind">;

class IngredientPicker extends LitElement {
  static properties = { app: { attribute: false }, _query: { state: true }, _own: { state: true } };
  app!: App;
  _query = "";
  _own = false;

  protected firstUpdated() {
    this.renderRoot.querySelector("input")?.focus();
  }

  render() {
    const { catalog } = this.app;
    const typed = this._query.trim();
    const found = catalog.search(typed).slice(0, 30);
    return html`
      <input type="search" autocomplete="off" aria-label=${t("edit.pick")} placeholder=${t("edit.pick")} .value=${this._query}
        @input=${(ev: Event) => {
          this._query = (ev.target as HTMLInputElement).value;
          this._own = false;
        }}
        @keydown=${(ev: KeyboardEvent) => {
          if (ev.key === "Enter" && found.length) this.pick(found[0].one);
          if (ev.key === "Escape") this.close();
        }} />
      ${found.length
        ? html`<div class="found">${found.map(
            ({ one, alias }) => html`<button type="button" @click=${() => this.pick(one)}>
              <span>${one.name}</span><span class="about">${[...catalog.above(one.id), ...(alias ? [alias] : [])].join(" › ")}</span>
            </button>`,
          )}</div>`
        : nothing}
      ${typed && !found.some(({ one }) => fold(one.name) === fold(typed))
        ? this._own
          ? html`<label>${t("add.ownUnder")}
              <select @change=${(ev: Event) => this.addOwn(typed, (ev.target as HTMLSelectElement).value)}>${ingredientOptions(catalog, "", true)}</select>
              <span class="hint">${t("add.ownHint")}</span>
            </label>`
          : html`<button type="button" @click=${() => (this._own = true)}><ha-icon icon="mdi:plus"></ha-icon>${t("add.own", { name: typed })}</button>`
        : nothing}
      <button type="button" @click=${() => this.close()}>${t("common.cancel")}</button>
    `;
  }

  /** `under` is what the user's own ingredient is closest to. */
  private async addOwn(name: string, under: string) {
    const made = await this.app.run(api.saveIngredient(this.app.hass, { name, ...chosen(under) }));
    if (made) this.pick(made);
  }

  private pick({ id, kind }: Picked) {
    this.dispatchEvent(new CustomEvent<Picked>("picked", { detail: { id, kind } }));
  }
  private close() {
    this.dispatchEvent(new CustomEvent("closed"));
  }

  static styles = [
    shared,
    recipeStyles,
    css`
      :host {
        margin: 8px 0;
        padding: 12px;
        border-radius: 8px;
        background: var(--secondary-background-color);
      }
      input {
        margin: 0 0 8px;
        background: var(--card-background-color);
      }
      label {
        margin-top: 8px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .found {
        max-height: 300px;
        overflow-y: auto;
        margin-bottom: 8px;
      }
      .found button {
        display: flex;
        width: 100%;
        min-height: 44px;
        justify-content: space-between;
        border: 0;
        border-radius: 0;
        text-align: start;
        color: var(--primary-text-color);
      }
    `,
  ];
}
define("swizzle-ingredient-picker", IngredientPicker);
