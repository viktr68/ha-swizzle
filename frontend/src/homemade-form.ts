// Writing how something is made at home (SPEC §6d). Swizzle's own recipe is where it starts from, when there is one.
// Fires "done" when it was saved, or not wanted after all.

import { LitElement, css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { api, type Homemade, type HomemadeLine } from "./api";
import type { App } from "./app";
import { define } from "./define";
import "./delete-button";
import { homemadeSteps } from "./homemade.ts";
import { t, type Key } from "./i18n/index.ts";
import "./ingredient-picker";
import type { Picked } from "./ingredient-picker";
import { recipeStyles, shared } from "./styles";
import { entered, entry, hasAmount, parseAmount, toMl, withUnit, type Entry } from "./units";

interface Draft extends Entry {
  key: number;
  ingredient_id: string;
}
let nextKey = 1;

class HomemadeForm extends LitElement {
  static properties = { app: { attribute: false }, ingredientId: { attribute: false }, _lines: { state: true }, _picking: { state: true }, _busy: { state: true } };
  app!: App;
  ingredientId = "";
  _lines: Draft[] = [];
  _picking = false;
  _busy = false;
  /** What it makes, kept as it was written until another number is typed. */
  private _makes!: Entry;

  connectedCallback() {
    super.connectedCallback();
    const { catalog, data } = this.app;
    const recipe = catalog.get(this.ingredientId)?.homemade;
    const units = data.settings.units;
    this._lines = (recipe?.lines ?? []).map(({ ingredient_id, amount, unit }) => ({ key: nextKey++, ingredient_id, ...entry({ amount, unit }, units) }));
    this._makes = entry({ amount: recipe?.makes_ml ?? null, unit: "ml" }, units);
    this._makes.unit = units;
    this._picking = !recipe;
  }

  render() {
    const { book, catalog } = this.app;
    const one = catalog.get(this.ingredientId);
    if (!one) return nothing;
    const recipe = one.homemade;
    const units = ["g", ...book.lists.units.filter(hasAmount)];
    const own = catalog.ownHomemade(one.id);
    return html`<form class="card" @submit=${this.save} @keydown=${this.enter}>
      <h3>${t("homemade.title")}</h3>
      ${repeat(this._lines, (line) => line.key, (line) => this.row(line, units))}
      ${this._picking
        ? html`<swizzle-ingredient-picker .app=${this.app} @picked=${this.picked} @closed=${() => (this._picking = false)}></swizzle-ingredient-picker>`
        : html`<button type="button" class="add" @click=${() => (this._picking = true)}><ha-icon icon="mdi:plus"></ha-icon>${t("edit.addLine")}</button>`}
      <div class="pair">
        <label>${t("homemade.makesField", { unit: this._makes.unit })}
          <input name="makes" inputmode="decimal" required autocomplete="off" .defaultValue=${this._makes.text} @input=${(ev: Event) => {
            this.check(ev);
            this._makes = { text: (ev.target as HTMLInputElement).value, unit: this._makes.unit };
          }} />
        </label>
        <label>${t("homemade.keepsField")}
          <input name="days" type="number" inputmode="numeric" min="0" max="3650" .defaultValue=${String(recipe?.fresh_days ?? "")} />
          <span class="hint">${t("homemade.keepsHint")}</span>
        </label>
      </div>
      <label>${t("homemade.stepsField")}
        <textarea name="steps" rows="6" .defaultValue=${recipe ? homemadeSteps(recipe, catalog).join("\n") : ""}></textarea>
        <span class="hint">${t("homemade.stepsHint")}</span>
      </label>
      <div class="actions">
        <button class="primary" ?disabled=${this._busy || !this._lines.length}>${t("common.save")}</button>
        <button type="button" @click=${this.done}>${t("common.cancel")}</button>
        ${own ? this.forget(one.builtin && !!this.app.catalog.swizzlesHomemade(one.id)) : nothing}
      </div>
    </form>`;
  }

  /** The household's recipe goes: back to Swizzle's, or to none. */
  private forget(back: boolean) {
    return html`<swizzle-delete-button .text=${t(back ? "homemade.back" : "homemade.remove")} .sure=${t(back ? "homemade.backSure" : "homemade.removeSure")} .yes=${t(back ? "homemade.back" : "homemade.remove")} @confirmed=${() => this.send(null)}></swizzle-delete-button>`;
  }

  /** Enter in a field on the way through doesn't send it off half done. */
  private enter = (ev: KeyboardEvent) => {
    if (ev.key === "Enter" && ev.composedPath()[0] instanceof HTMLInputElement) ev.preventDefault();
  };

  private check(ev: Event) {
    const input = ev.target as HTMLInputElement;
    input.setCustomValidity(!input.value.trim() || parseAmount(input.value) !== undefined ? "" : t("edit.badAmount"));
  }

  private change(key: number, change: Partial<Draft>) {
    this._lines = this._lines.map((line) => (line.key === key ? { ...line, ...change } : line));
  }

  private row(line: Draft, units: string[]) {
    const name = this.app.catalog.name(line.ingredient_id);
    return html`<div class="line">
      <span class="name">${name}</span>
      <input class="amount" inputmode="decimal" required autocomplete="off" aria-label=${`${t("edit.amount")}: ${name}`} .value=${line.text}
        @input=${(ev: Event) => {
          this.check(ev);
          this.change(line.key, { text: (ev.target as HTMLInputElement).value, written: undefined });
        }} />
      <select aria-label=${`${t("edit.unit")}: ${name}`} @change=${(ev: Event) => this.change(line.key, { written: undefined, ...withUnit(line, (ev.target as HTMLSelectElement).value) })}>
        ${units.map((unit) => html`<option value=${unit} .selected=${unit === line.unit}>${t(`unitName.${unit}` as Key)}</option>`)}
      </select>
      <button type="button" class="icon" aria-label=${t("edit.remove", { name })} @click=${() => (this._lines = this._lines.filter((one) => one !== line))}><ha-icon icon="mdi:close"></ha-icon></button>
    </div>`;
  }

  private picked = (ev: CustomEvent<Picked>) => {
    const { id, kind } = ev.detail;
    this._picking = false;
    const unit = kind === "bitters" ? "dash" : kind === "fresh" ? "piece" : kind === "pantry" ? "g" : this.app.data.settings.units;
    const key = nextKey++;
    this._lines = [...this._lines, { key, ingredient_id: id, text: "", unit }];
    void this.updateComplete.then(() => [...this.renderRoot.querySelectorAll<HTMLInputElement>(".line .amount")].at(-1)?.focus());
  };

  private done = () => this.dispatchEvent(new CustomEvent("done"));

  private save = async (ev: SubmitEvent) => {
    ev.preventDefault();
    const form = new FormData(ev.target as HTMLFormElement);
    const lines = this._lines.map(({ ingredient_id, text, unit, written }) => ({ ingredient_id, ...entered({ text, unit, written }) }) as HomemadeLine);
    const makes = entered(this._makes);
    const days = String(form.get("days")).trim();
    const steps = String(form.get("steps")).split("\n").map((one) => one.trim()).filter(Boolean);
    await this.send({ lines, makes_ml: toMl(makes.amount!, makes.unit as "ml"), fresh_days: days ? Number(days) : null, steps });
  };

  private async send(recipe: Homemade | null) {
    if (this._busy) return;
    const { hass, run, say } = this.app;
    this._busy = true;
    const saved = await run(api.saveHomemade(hass, this.ingredientId, recipe));
    this._busy = false;
    if (saved === undefined) return;
    say(t("item.saved"));
    this.done();
  }

  static styles = [
    shared,
    recipeStyles,
    css`
      .line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
        padding: 8px 0;
        border-bottom: 1px solid var(--divider-color);
      }
      .name {
        flex: 1 0 100%;
        color: var(--primary-text-color);
      }
      .line input {
        flex: 0 0 96px;
        width: 96px;
      }
      .line select {
        flex: 1;
        width: auto;
        min-width: 0;
        max-width: 220px;
      }
      .icon {
        flex: none;
        width: 44px;
        min-height: 44px;
        padding: 0;
        border: 0;
        color: var(--secondary-text-color);
      }
      .add {
        margin: 12px 0;
      }
      .pair {
        margin-top: 12px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-homemade-form", HomemadeForm);
