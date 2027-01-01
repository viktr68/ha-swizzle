// "Make it at home" on an ingredient's page (SPEC §6d): what goes in, how it is made, and that it was made today.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { api, type Homemade, type Item } from "./api";
import type { App } from "./app";
import { mlText } from "./batch.ts";
import { define } from "./define";
import { rememberedBar } from "./device.ts";
import { homemadeAmount, homemadeName, homemadeSteps, PARTS } from "./homemade.ts";
import "./homemade-form";
import { t } from "./i18n/index.ts";
import { ingredientPic, picStyles } from "./ingredient-pic";
import { isMeasured, itemName, type Ingredient } from "./model";
import { follow, ingredientPath } from "./nav";
import { recipeStyles, shared } from "./styles";
import { fromMl, parseAmount, showNumber, toMl } from "./units";

/** What is made at home now and then, so that the household is asked how. Any other that has a recipe shows it too. */
const OFTEN = ["syrup", "liqueur", "bitters", "juice", "mixer", "pantry", "other"];
const NEW = "new:";

class HomemadeCard extends LitElement {
  static properties = {
    app: { attribute: false }, ingredientId: { attribute: false }, _times: { state: true }, _much: { state: true }, _editing: { state: true }, _busy: { state: true },
  };
  app!: App;
  ingredientId = "";
  _times = 1;
  /** How much was made, as typed; none: what the recipe makes. */
  _much?: string;
  _editing = false;
  _busy = false;

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("ingredientId")) return;
    this._times = 1;
    this._much = undefined;
    this._editing = false;
  }

  render() {
    const { canEdit, catalog } = this.app;
    const one = catalog.get(this.ingredientId);
    if (!one) return nothing;
    if (this._editing) {
      const done = () => (this._editing = false);
      return html`<swizzle-homemade-form .app=${this.app} .ingredientId=${one.id} @done=${done}></swizzle-homemade-form>`;
    }
    if (one.homemade) return this.recipe(one, one.homemade);
    if (!canEdit || (one.builtin && !OFTEN.includes(one.kind))) return nothing;
    return html`<div class="card"><h3>${t("homemade.title")}</h3>${this.editButton("homemade.write")}</div>`;
  }

  private editButton(text: "homemade.write" | "homemade.edit") {
    return html`<button @click=${() => (this._editing = true)}><ha-icon icon="mdi:pencil"></ha-icon>${t(text)}</button>`;
  }

  private recipe(one: Ingredient, recipe: Homemade) {
    const { canEdit, catalog, data, hass } = this.app;
    const { units, weights } = data.settings;
    const days = catalog.homemadeKeeps(one.id);
    const facts = [t("homemade.makes", { amount: mlText(recipe.makes_ml * this._times, units) }), days ? t("homemade.keeps", { days: t("fresh.days", { count: days }) }) : ""];
    const steps = homemadeSteps(recipe, catalog, this._times);
    return html`<div class="card">
      <h3>${t("homemade.title")}</h3>
      <p class="muted">${facts.filter(Boolean).join(" · ")}${catalog.ownHomemade(one.id) && one.builtin ? ` · ${t("homemade.yours")}` : ""}</p>
      <div class="choices times" role="group" aria-label=${t("make.times")}>
        ${PARTS.map((times) => html`<button aria-pressed=${times === this._times} @click=${() => this.scale(times)}>×${showNumber(times, "piece")}</button>`)}
      </div>
      <ul class="lines">${recipe.lines.map((line) => {
        const path = ingredientPath(line.ingredient_id);
        return html`<li class="pictured">
          ${ingredientPic(hass, catalog, line.ingredient_id, 36)}
          <span class="amount">${homemadeAmount(line, units, weights, this._times)}</span>
          <span class="what"><a class="ingredient" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${homemadeName(line, catalog, this._times)}</a></span>
        </li>`;
      })}</ul>
      ${steps.length ? html`<ol class="steps">${steps.map((step) => html`<li>${step}</li>`)}</ol>` : nothing}
      ${days ? html`<p class="hint">${t("fresh.hint")}</p>` : nothing}
      ${canEdit ? html`${this.today(one, recipe)}<div class="actions">${this.editButton("homemade.edit")}</div>` : nothing}
    </div>`;
  }

  private scale(times: number) {
    this._times = times;
    this._much = undefined;
  }

  /** How much it was, and where it goes: in a bottle that is there, or a new one. */
  private today(one: Ingredient, recipe: Homemade) {
    const { catalog, data, ready } = this.app;
    const unit = data.settings.units;
    const choice = ready.pick(rememberedBar());
    const bars = data.bars.filter((bar) => !bar.away);
    const near = (item: Item) => (item.bar_id === choice ? 0 : item.bar_id === null || bars.some((bar) => bar.id === item.bar_id) ? 1 : 2);
    // A bottle with unopened ones beside it was bought.
    const bottles = data.items.filter((item) => item.ingredient_id === one.id && !item.spares).sort((a, b) => near(a) - near(b));
    const where = (item: Item) => [
      itemName(item, catalog),
      data.bars.length > 1 ? (data.bars.find((bar) => bar.id === item.bar_id)?.name ?? t("common.shared")) : "",
      item.status === "out" ? t("bar.out") : item.remaining_ml ? t("bar.left", { amount: mlText(item.remaining_ml, unit) }) : "",
    ].filter(Boolean).join(" · ");
    const places = [...bars.filter((bar) => bar.id === choice), ...bars.filter((bar) => bar.id !== choice)];
    return html`<form class="today" @submit=${(ev: SubmitEvent) => this.make(ev, one, recipe)}>
      <div class="pair">
        ${isMeasured(one.kind)
          ? html`<label>${t("homemade.much", { unit })}
              <input name="much" inputmode="decimal" required autocomplete="off" .value=${this._much ?? showNumber(fromMl(recipe.makes_ml * this._times, unit), "ml")} @input=${this.type} />
            </label>`
          : nothing}
        <label>${t("homemade.into")}
          <select name="into">
            ${bottles.map((item) => html`<option value=${item.id}>${where(item)}</option>`)}
            ${places.map((bar) => html`<option value=${NEW + bar.id}>${t("homemade.newOne", { bar: bar.name })}</option>`)}
            ${bars.length > 1 ? html`<option value=${NEW}>${t("homemade.newOne", { bar: t("common.shared") })}</option>` : nothing}
          </select>
        </label>
      </div>
      <div class="actions"><button class="primary" ?disabled=${this._busy}><ha-icon icon="mdi:check"></ha-icon>${t("homemade.made")}</button></div>
      <p class="hint">${t("homemade.taken")}</p>
    </form>`;
  }

  private type = (ev: Event) => {
    const input = ev.target as HTMLInputElement;
    this._much = input.value;
    input.setCustomValidity(!input.value.trim() || parseAmount(input.value) !== undefined ? "" : t("edit.badAmount"));
  };

  private async make(ev: SubmitEvent, one: Ingredient, recipe: Homemade) {
    ev.preventDefault();
    if (this._busy) return;
    const { data, hass, run, say } = this.app;
    const into = String(new FormData(ev.target as HTMLFormElement).get("into"));
    // As it was worked out, not as it was rounded to be shown.
    const ml = this._much === undefined ? recipe.makes_ml * this._times : toMl(parseAmount(this._much)!, data.settings.units);
    const to = into.startsWith(NEW) ? { bar_id: into.slice(NEW.length) || null } : { bar_id: null, item_id: into };
    this._busy = true;
    const made = await run(api.makeHomemade(hass, { ingredient_id: one.id, ml, times: this._times, ...to }));
    this._busy = false;
    if (!made) return;
    this._much = undefined;
    say(t("homemade.done", { name: one.name }), () => void run(api.undoHomemade(hass, made.undo)));
  }

  static styles = [
    shared,
    recipeStyles,
    picStyles,
    css`
      p {
        margin: 0 0 8px;
      }
      .times button {
        min-width: 48px;
      }
      .lines .amount {
        flex-basis: 96px;
      }
      .lines .ingredient {
        color: inherit;
        text-decoration: underline;
        text-decoration-color: var(--divider-color);
        text-underline-offset: 3px;
      }
      .steps {
        margin: 12px 0;
      }
      .pair {
        align-items: end;
      }
      .today {
        margin: 16px 0;
        padding: 16px 0 4px;
        border-top: 1px solid var(--divider-color);
        border-bottom: 1px solid var(--divider-color);
      }
      .today .hint {
        margin-top: 8px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-homemade", HomemadeCard);
