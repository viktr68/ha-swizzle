// Make a batch (SPEC §7d): the sums for a bottle or for so many drinks, and "I made it".

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import { api, type ServedHow } from "./api";
import type { App } from "./app";
import { bottleFor, canBatch, drinksIn, freezerText, goesIn, mlText, MOST_DRINKS, MOST_WATER, ofOne, percentText, sameDay, SERVED, sizeUnit, SIZES, strengthIn, tooLittle, usualServed, usualWater, where } from "./batch.ts";
import { batchPath } from "./batch-parts";
import { define } from "./define";
import { rememberedBar } from "./device.ts";
import { t } from "./i18n/index.ts";
import { picStyles } from "./ingredient-pic";
import { leavePage, replacePage } from "./nav";
import { lineRows } from "./recipe-parts";
import { amountText, lineName, listOf, type Version } from "./recipes";
import { recipeStyles, shared } from "./styles";
import { parseAmount } from "./units";

class BatchForm extends LitElement {
  static properties = {
    app: { attribute: false }, versionId: { attribute: false }, drinks: { attribute: false }, barId: { attribute: false }, _by: { state: true }, _size: { state: true }, _own: { state: true }, _drinks: { state: true },
    _served: { state: true }, _water: { state: true }, _hand: { state: true }, _bar: { state: true }, _place: { state: true }, _busy: { state: true },
  };
  app!: App;
  versionId = "";
  /** How many it is for and where, when an evening that is prepared asks for it. */
  drinks = "";
  barId = "";
  _by: "size" | "drinks" = "size";
  /** In ml; what was typed when that is another. */
  _size = 700;
  _own: string | undefined;
  _drinks = "8";
  /** Undefined until picked: then as the recipe has it. */
  _served?: ServedHow;
  _water?: number;
  _hand: number[] = [];
  _bar = "";
  _place = "";
  _busy = false;

  protected willUpdate(changed: PropertyValues) {
    if (!["versionId", "drinks", "barId"].some((one) => changed.has(one))) return;
    this._served = this._water = undefined;
    this._hand = [];
    this._bar = this.barId;
    if (!this.drinks) return;
    this._by = "drinks";
    this._drinks = this.drinks;
  }

  /** Everything worked out from what is picked. */
  private sums(version: Version) {
    const { catalog, data, ready } = this.app;
    const put = goesIn(version, catalog, this._hand);
    const served = this._served ?? usualServed(version, put, catalog);
    const water = this._water ?? usualWater(version, served);
    const pure = ofOne(version, put);
    const each = pure * (1 + water);
    const unit = sizeUnit(data.settings.units);
    const typed = this._own === undefined ? undefined : (parseAmount(this._own) ?? 0) * (unit === "cl" ? 10 : 1);
    const size = typed ?? this._size;
    const asked = Math.floor(Number(this._drinks)) || 0;
    const drinks = this._by === "size" ? drinksIn(size, each) : asked >= 1 && asked <= MOST_DRINKS ? asked : 0;
    const bar = this._bar || ready.version(version.id, ready.pick(rememberedBar())).bar.id;
    return { put, served, water, pure, each, size, drinks, bar, total: drinks * each, bottle: this._by === "size" ? size : bottleFor(drinks * each) };
  }

  render() {
    const { book, catalog, data, hass, ready } = this.app;
    const version = book.version(this.versionId);
    const drink = version && book.drink(version.drink_id);
    if (!version || !drink) return html`<div class="card"><p class="muted">${t("drinks.gone")}</p></div>`;
    if (!canBatch(version, catalog)) return html`<div class="card"><p class="muted">${t("batch.nothing")}</p></div>`;
    const units = data.settings.units;
    const unit = sizeUnit(units);
    const sums = this.sums(version);
    const { put, served, water, pure, drinks, total, bottle, bar } = sums;
    const times = drinks / version.serves;
    const freezer = freezerText(strengthIn(version, put, water, catalog));
    const may = version.lines.flatMap((line, i) => (where(line, catalog) === "may" ? [{ line, i }] : []));
    const waits = version.lines.filter((_, i) => !put.includes(i));
    const wants = sameDay(version.lines[put.find((i) => sameDay(version.lines[i], catalog)) ?? -1] ?? { ingredient_id: "" }, catalog);
    const short = tooLittle(version, put, drinks, data.items, bar, catalog);
    const pictured = { hass, side: 36 };
    return html`
      <div class="card">
        <h2>${t("batch.title")}</h2>
        <p class="muted">${drink.name}${drink.versions.length > 1 ? ` · ${version.name}` : ""}</p>
        <div class="choices" role="group" aria-label=${t("batch.how")}>
          ${(["size", "drinks"] as const).map((by) => html`<button aria-pressed=${this._by === by} @click=${() => (this._by = by)}>${t(by === "size" ? "batch.bySize" : "batch.byDrinks")}</button>`)}
        </div>
        ${this._by === "size"
          ? html`<div class="choices sizes" role="group" aria-label=${t("batch.bySize")}>
                ${SIZES.map((size) => html`<button aria-pressed=${this._own === undefined && this._size === size} @click=${() => ((this._size = size), (this._own = undefined))}>${amountText({ amount: unit === "cl" ? size / 10 : size, unit })}</button>`)}
                <button aria-pressed=${this._own !== undefined} @click=${() => (this._own ??= "")}>${t("batch.otherSize")}</button>
              </div>
              ${this._own !== undefined
                ? html`<label class="small">${t("amount.size", { unit })}<input inputmode="decimal" autocomplete="off" .value=${live(this._own)} @input=${(ev: Event) => (this._own = (ev.target as HTMLInputElement).value)} /></label>`
                : nothing}`
          : html`<label class="small">${t("log.howManyDrinks")}<input type="number" min="1" max=${MOST_DRINKS} step="1" .value=${live(this._drinks)} @input=${(ev: Event) => (this._drinks = (ev.target as HTMLInputElement).value)} /></label>`}
        <p class="total" role="status">${drinks
          ? html`<strong>${t("log.drinks", { count: drinks })}</strong> · ${water ? t("batch.total", { amount: mlText(total, units) }) : mlText(total, units)}${this._by === "drinks" ? ` · ${bottle ? t("batch.bottle", { size: amountText({ amount: unit === "cl" ? bottle / 10 : bottle, unit }) }) : t("batch.bottles")}` : ""}`
          : t(this._by === "size" ? "batch.tooSmall" : "batch.fromTo", { most: MOST_DRINKS })}</p>
      </div>

      <div class="card">
        <h3>${t("batch.serve")}</h3>
        <div class="choices" role="group" aria-label=${t("batch.serve")}>
          ${SERVED.map((one) => html`<button aria-pressed=${one === served} @click=${() => ((this._served = one), (this._water = undefined))}>${t(`batch.serve_${one}`)}</button>`)}
        </div>
        <label class="water">${t("batch.water", { percent: percentText(water) })}
          <input type="range" min="0" max=${MOST_WATER * 100} step="0.5" aria-valuetext=${percentText(water)} .value=${live(String(water * 100))} @input=${(ev: Event) => (this._water = Number((ev.target as HTMLInputElement).value) / 100)} />
          <span class="hint">${t(served === "usual" ? "batch.waterUsual" : "batch.waterHint")}</span>
        </label>
        ${may.length
          ? html`<h4>${t("batch.byHand")}</h4>
              ${may.map(({ line, i }) => html`<label class="check"><input type="checkbox" .checked=${live(this._hand.includes(i))} @change=${(ev: Event) => this.byHand(i, (ev.target as HTMLInputElement).checked)} />
                <span>${lineName(line, catalog)}${sameDay(line, catalog) ? html`<span class="hint">${t("batch.byHandHint")}</span>` : nothing}</span></label>`)}`
          : nothing}
      </div>

      ${drinks
        ? html`<div class="card">
            <h3>${t("batch.inBottle")}</h3>
            <ul class="lines">
              ${lineRows(put.map((i) => ({ ...version.lines[i], optional: false })), book, units, times, undefined, pictured)}
              ${water ? html`<li><span class="nopic"></span><span class="amount">${mlText(pure * water * drinks, units)}</span><span class="what">${t("batch.addWater")}</span></li>` : nothing}
            </ul>
            ${short.length ? html`<p class="warn">${t("batch.short", { list: listOf(short.map(({ id, left }) => t("batch.shortOne", { name: catalog.inline(id), left: mlText(left, units) }))) })}</p>` : nothing}
            ${wants ? html`<p class="warn">${t("batch.sameDay")}</p>` : nothing}
            <p class="advice"><ha-icon icon="mdi:snowflake"></ha-icon><span>${[freezer.strength, freezer.advice].filter(Boolean).join(" · ")}</span></p>
          </div>
          ${waits.length || version.garnish.length
            ? html`<div class="card">
                <h3>${t("batch.perDrink")}</h3>
                <ul class="lines">${lineRows([...waits, ...version.garnish.map((line) => ({ ...line, optional: false }))], book, units, 1 / version.serves, undefined, pictured)}</ul>
              </div>`
            : nothing}
          <div class="card">
            <div class="pair">
              ${ready.used.length > 1
                ? html`<label>${t("batch.bar")}<select @change=${(ev: Event) => (this._bar = (ev.target as HTMLSelectElement).value)}>
                    ${ready.used.map((one) => html`<option value=${one.id} ?selected=${one.id === bar}>${one.name}</option>`)}
                  </select></label>`
                : nothing}
              ${data.settings.locations.length
                ? html`<label>${t("batch.place")}<select @change=${(ev: Event) => (this._place = (ev.target as HTMLSelectElement).value)}>
                    <option value="">${t("bar.noPlace")}</option>
                    ${data.settings.locations.map((one) => html`<option value=${one.id} ?selected=${one.id === this._place}>${one.name}</option>`)}
                  </select></label>`
                : nothing}
            </div>
            <p class="muted">${t("batch.madeHint")}</p>
            <div class="actions">
              <button class="primary" ?disabled=${this._busy} @click=${() => this.make(version, drink.name, sums)}><ha-icon icon="mdi:check"></ha-icon>${t("batch.made")}</button>
              <button @click=${() => leavePage("drinks")}>${t("common.cancel")}</button>
            </div>
          </div>`
        : nothing}
    `;
  }

  private byHand(i: number, put: boolean) {
    this._hand = put ? [...this._hand, i] : this._hand.filter((one) => one !== i);
  }

  private async make(version: Version, name: string, { drinks, served, water, bottle, bar }: ReturnType<BatchForm["sums"]>) {
    if (this._busy) return;
    const { hass, run, say } = this.app;
    this._busy = true;
    const batch = await run(api.makeBatch(hass, { version_id: version.id, bar_id: bar, drinks, served, water, by_hand: this._hand, size_ml: bottle ?? null, location: this._place || null }));
    this._busy = false;
    if (!batch) return;
    replacePage(batchPath(batch.id));
    say(t("batch.isMade", { name }), () => {
      if (location.pathname === batchPath(batch.id)) leavePage("drinks");
      void run(api.undoBatch(hass, batch.id));
    });
  }

  static styles = [
    shared,
    recipeStyles,
    picStyles,
    css`
      h3 {
        margin-bottom: 10px;
      }
      .muted {
        margin: 0 0 12px;
      }
      .sizes,
      .small {
        margin-top: 12px;
      }
      .small {
        max-width: 200px;
        margin-bottom: 0;
      }
      .total {
        margin: 12px 0 0;
        font-size: 17px;
      }
      .water {
        margin: 16px 0 0;
      }
      .water input[type="range"] {
        padding: 0;
        border: 0;
        background: none;
        accent-color: var(--primary-color);
      }
      .check {
        margin: 8px 0 0;
      }
      .lines li {
        align-items: center;
      }
      .nopic {
        flex: none;
        width: 36px;
      }
      .warn {
        margin: 8px 0 0;
        color: var(--error-color, #db4437);
        font-size: 14px;
      }
      .advice {
        display: flex;
        gap: 8px;
        margin: 12px 0 0;
      }
      ha-icon {
        flex: none;
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-batch-form", BatchForm);
