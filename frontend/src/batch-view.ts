// A batch in the bar (SPEC §7d): what is left of it, how to serve one, and correcting it.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { api, type Batch } from "./api";
import type { App } from "./app";
import { batchName, mlText, percentText, strengthIn, toAdd } from "./batch.ts";
import { keepsLine, whereLeft } from "./batch-parts";
import { define } from "./define";
import "./delete-button";
import { rememberedBar } from "./device.ts";
import { stateLine, stateStyles } from "./drink-parts";
import { showDate } from "./freshness.ts";
import { showGlass } from "./glass-view";
import { t, type Key } from "./i18n/index.ts";
import { picStyles } from "./ingredient-pic";
import { ALL } from "./model";
import { follow, leavePage, toPath } from "./nav";
import { logBatch, logged } from "./pour-parts";
import { lineRows } from "./recipe-parts";
import { recipeStyles, shared } from "./styles";
import "./temperature";

class BatchView extends LitElement {
  static properties = { app: { attribute: false }, batchId: { attribute: false }, orderId: { attribute: false }, _many: { state: true }, _busy: { state: true } };
  app!: App;
  batchId = "";
  /** Opened for something a guest asked for (SPEC §7b), which is then what was poured. */
  orderId = "";
  /** How many are poured at once. */
  _many = 1;
  _busy = false;

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("batchId") || changed.has("orderId")) this._many = 1;
  }

  render() {
    const { book, canEdit, catalog, data, hass, ready } = this.app;
    const batch = data.batches.find((one) => one.id === this.batchId);
    if (!batch) return html`<div class="card"><p class="muted">${t("batch.gone")}</p></div>`;
    const { name, version } = batchName(batch, book);
    const drink = book.drink(batch.drink_id);
    const of = book.version(batch.version_id) ?? drink?.house;
    const choice = ready.pick(rememberedBar());
    const found = ready.batch(batch, choice) ?? ready.batch(batch, ALL);
    const units = data.settings.units;
    const to = drink && toPath("drinks", "drink", drink.id);
    const { lines, garnish } = toAdd(batch);
    const { until, state } = ready.matches.batches[batch.id] ?? {};
    const many = Math.min(this._many, batch.left);
    const pictured = { hass, side: 36 };
    const facts = [t("batch.madeOn", { date: showDate(batch.made_on) }), batch.water ? t("batch.water", { percent: percentText(batch.water) }) : "", until && !state ? t("batch.until", { date: showDate(until) }) : ""];
    return html`
      <div class="card">
        <div class="top">
          <div>
            <h2>${to ? html`<a href=${to} @click=${(ev: MouseEvent) => follow(ev, to)}>${name}</a>` : name}</h2>
            ${version ? html`<p class="muted">${version}</p>` : nothing}
            <p class="left">${batch.left ? whereLeft(this.app, batch) : t("batch.empty")}</p>
            <p class="muted">${facts.filter(Boolean).join(" · ")}</p>
            ${batch.left ? keepsLine(this.app, batch) : nothing}
          </div>
          ${of ? showGlass(of.glass, 96) : nothing}
        </div>
        ${batch.left
          ? html`<p class="serve">${t(`batch.pour_${batch.served}`, { amount: mlText(batch.ml * many, units), method: t(`method.${batch.method}` as Key) })}</p>
              ${lines.length || garnish.length
                ? html`<h4>${t("batch.add")}</h4>
                    <ul class="lines">${lineRows([...lines, ...garnish.map((line) => ({ ...line, optional: false }))], book, units, many, found && { ready, found: [...found.match.lines, ...found.match.garnish], bar: found.bar.id }, pictured)}</ul>`
                : nothing}
              ${found && of && !["ready", "swap"].includes(found.match.state) ? stateLine(this.app, { version: of, match: found.match, bar: found.bar, bars: [found.bar] }, found.bar.id) : nothing}
              ${batch.left > 1 && !this.orderId
                ? html`<div class="choices many" role="group" aria-label=${t("log.howManyDrinks")}>
                    ${[1, 2, 3, 4, 6, 8].filter((n) => n <= batch.left).map((n) => html`<button aria-pressed=${n === many} @click=${() => (this._many = n)}>×${n}</button>`)}
                  </div>`
                : nothing}
              <div class="actions">
                <button class="primary" ?disabled=${this._busy} @click=${() => this.pour(batch, choice, many, name)}><ha-icon icon="mdi:check"></ha-icon>${t("batch.log")}</button>
              </div>`
          : nothing}
      </div>
      <div class="card">
        <h3>${t("batch.inBottle")}</h3>
        <ul class="lines">
          ${lineRows(batch.put.map((i) => ({ ...batch.lines[i], optional: false })), book, units, batch.drinks / batch.serves, undefined, pictured)}
          ${batch.water ? html`<li class="pictured"><span class="nopic"></span><span class="amount">${mlText((batch.ml * batch.drinks * batch.water) / (1 + batch.water), units)}</span><span class="what">${t("batch.addWater")}</span></li>` : nothing}
        </ul>
        <swizzle-freezer-advice .app=${this.app} .place=${batch.location} .abv=${strengthIn(batch, batch.put, batch.water, catalog, data.items.filter((one) => batch.items_used.some((used) => used.item_id === one.id)))}></swizzle-freezer-advice>
      </div>
      ${canEdit && !this.orderId ? this.edit(batch, name) : nothing}
    `;
  }

  private edit(batch: Batch, name: string) {
    const { data, ready } = this.app;
    const bars = data.bars.filter((one) => !one.away || one.id === batch.bar_id);
    return html`<form class="card" @submit=${(ev: SubmitEvent) => this.save(ev, batch)}>
      <h3>${t("batch.correct")}</h3>
      <div class="pair">
        <label>${t("batch.howManyLeft", { most: batch.drinks })}<input name="left" type="number" min="0" max=${batch.drinks} step="1" required .value=${String(batch.left)} /></label>
        ${ready.used.length > 1 || bars.length > 1
          ? html`<label>${t("batch.bar")}<select name="bar_id">
              <option value="" ?selected=${!batch.bar_id}>${t("common.shared")}</option>
              ${bars.map((one) => html`<option value=${one.id} ?selected=${one.id === batch.bar_id}>${one.name}</option>`)}
            </select></label>`
          : nothing}
        ${data.settings.locations.length
          ? html`<label>${t("batch.place")}<select name="location">
              <option value="">${t("bar.noPlace")}</option>
              ${data.settings.locations.map((one) => html`<option value=${one.id} ?selected=${one.id === batch.location}>${one.name}</option>`)}
            </select></label>`
          : nothing}
      </div>
      <label>${t("evening.notes")}<textarea name="notes" rows="2" maxlength="5000" .value=${batch.notes ?? ""}></textarea></label>
      <div class="actions">
        <button class="primary" ?disabled=${this._busy}>${t("common.save")}</button>
        <swizzle-delete-button .text=${t("batch.throw")} .sure=${t("batch.throwSure")} .yes=${t("batch.throw")} @confirmed=${() => this.discard(batch, name)}></swizzle-delete-button>
      </div>
      <p class="hint">${t("batch.throwHint")}</p>
    </form>`;
  }

  private async pour(batch: Batch, choice: string, many: number, name: string) {
    this._busy = true;
    if (this.orderId) {
      const { hass, run } = this.app;
      const pour = await run(api.orderMade(hass, this.orderId, { batch_id: batch.id }));
      if (pour) logged(this.app, pour, name);
      // Back to the queue, as after making one.
      leavePage("tonight");
    } else await logBatch(this.app, batch, choice, many, name);
    this._busy = false;
  }

  private async save(ev: SubmitEvent, batch: Batch) {
    ev.preventDefault();
    const { hass, run, say } = this.app;
    const form = new FormData(ev.target as HTMLFormElement);
    const values: Partial<Pick<Batch, "left" | "bar_id" | "location" | "notes">> = {};
    const left = Number(form.get("left"));
    // Only what was changed: saying the same number again is no correction.
    if (left !== batch.left) values.left = left;
    for (const key of ["bar_id", "location", "notes"] as const) {
      if (!form.has(key)) continue;
      const value = String(form.get(key)).trim() || null;
      if (value !== batch[key]) values[key] = value;
    }
    if (!Object.keys(values).length) return;
    this._busy = true;
    const saved = await run(api.saveBatch(hass, batch.id, values));
    this._busy = false;
    if (saved) say(t("item.saved"));
  }

  private async discard(batch: Batch, name: string) {
    const { hass, run, say } = this.app;
    if ((await run(api.deleteBatch(hass, batch.id))) === undefined) return;
    say(t("batch.thrown", { name }));
    leavePage("drinks");
  }

  static styles = [
    shared,
    recipeStyles,
    stateStyles,
    picStyles,
    css`
      .top {
        display: flex;
        justify-content: space-between;
        gap: 12px;
      }
      h2 a {
        color: inherit;
      }
      p {
        margin: 0;
      }
      .left {
        font-size: 17px;
        font-weight: 500;
        margin: 4px 0;
      }
      .serve {
        margin-top: 12px;
        font-size: 17px;
      }
      .many {
        margin-top: 12px;
      }
      .many + .actions,
      .state,
      .actions {
        margin-top: 12px;
      }
      .nopic {
        flex: none;
        width: 36px;
      }
      .advice {
        display: flex;
        gap: 8px;
        margin-top: 12px;
      }
      form .hint {
        margin-top: 8px;
      }
      ha-icon {
        flex: none;
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-batch-view", BatchView);
