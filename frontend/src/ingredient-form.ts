// The form for an ingredient of the user's own: a new one, or one that is changed. Fires "saved" with the
// ingredient as the server has it, and "cancelled".

import { LitElement, html, nothing, type PropertyValues } from "lit";
import { api, type RawIngredient } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { t } from "./i18n/index.ts";
import { chosen, flavouredField, ingredientOptions, placed } from "./ingredient-select";
import { keepsFields, keepsFrom } from "./keeps";
import type { Ingredient } from "./model";
import { shared } from "./styles";

class IngredientForm extends LitElement {
  static properties = { app: { attribute: false }, one: { attribute: false }, name: { attribute: false }, save: { attribute: false }, _under: { state: true }, _busy: { state: true } };
  app!: App;
  /** The one to change; none: a new one. */
  one?: Ingredient;
  /** What a new one is called, as typed so far. */
  name = "";
  /** What the button says, when "Save" isn't it. */
  save = "";
  /** What it is closest to, as picked. */
  _under = "";
  _busy = false;

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("one") && changed.get("one")?.id !== this.one?.id) this._under = this.one ? placed(this.one) : "";
  }

  render() {
    const { catalog } = this.app;
    return html`<form @submit=${this.submit}>
      <label>${t("add.ownName")}<input name="name" required maxlength="80" .defaultValue=${this.one?.name ?? this.name} /></label>
      <label>${t("add.ownUnder")}
        <select name="under" required @change=${(ev: Event) => (this._under = (ev.target as HTMLSelectElement).value)}>${ingredientOptions(catalog, this._under, true)}</select>
        <span class="hint">${t("add.ownHint")}</span>
      </label>
      ${flavouredField(catalog, this._under, this.one?.flavoured)}
      ${this.one ? keepsFields(catalog, this.one.id) : nothing}
      <div class="actions">
        <button class="primary" ?disabled=${this._busy}>${this.save || t("common.save")}</button>
        <button type="button" @click=${() => this.dispatchEvent(new CustomEvent("cancelled"))}>${t("common.cancel")}</button>
      </div>
    </form>`;
  }

  private submit = async (ev: SubmitEvent) => {
    ev.preventDefault();
    if (this._busy) return;
    const form = new FormData(ev.target as HTMLFormElement);
    const { app: { catalog, hass, run }, one } = this;
    const keeps = one && keepsFrom(form, catalog, one.id);
    const values = { name: String(form.get("name")).trim(), ...chosen(String(form.get("under"))), flavoured: form.has("flavoured") };
    this._busy = true;
    const saved = await run(api.saveIngredient(hass, values, one?.id));
    const kept = !saved || keeps === undefined || (await run(api.setFresh(hass, saved.id, keeps))) !== undefined;
    this._busy = false;
    if (saved && kept) this.dispatchEvent(new CustomEvent<RawIngredient>("saved", { detail: saved }));
  };

  static styles = shared;
}
define("swizzle-ingredient-form", IngredientForm);
