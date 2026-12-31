// One pour: stars, photos and notes, and correcting what was logged (SPEC §4, Pour).

import { LitElement, css, html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { api, type Pour, type PourFields } from "./api";
import type { App } from "./app";
import { batchPath } from "./batch-parts";
import { showDate } from "./freshness.ts";
import { define } from "./define";
import "./delete-button";
import { showGlass } from "./glass-view";
import { language, t } from "./i18n/index.ts";
import { dayOf, fromField, toField } from "./log";
import { eveningPath } from "./evening-parts";
import { eveningName } from "./menus";
import { itemName } from "./model";
import { follow, leavePage, toPath } from "./nav";
import "./photos";
import { fromBatch } from "./pour-parts";
import { lineRows } from "./recipe-parts";
import { amountText, differences } from "./recipes";
import { starsOf } from "./stars";
import { recipeStyles, shared } from "./styles";
import { fromMl } from "./units";

class PourView extends LitElement {
  static properties = { app: { attribute: false }, pourId: { attribute: false }, _busy: { state: true } };
  app!: App;
  pourId = "";
  _busy = false;

  render() {
    const { log, data, book } = this.app;
    const pour = log.pour(this.pourId);
    if (!pour) return html`<div class="card"><p class="muted">${t("log.gone")}</p></div>`;
    const can = log.canChange(pour);
    const thing = log.thing(pour);
    const item = log.item(pour);
    const drink = book.drink(pour.drink_id);
    const to = item ? toPath("bar", "item", item.id) : drink ? toPath("drinks", "drink", drink.id) : "";
    const me = data.access.user_id;
    const others = Object.entries(pour.ratings).filter(([who]) => who !== me);
    const at = new Date(pour.made_on).toLocaleTimeString(language(), { hour: "2-digit", minute: "2-digit" });
    const facts = [`${showDate(dayOf(pour.made_on))} ${at}`, data.bars.length > 1 ? log.barName(pour) : "", log.howMany(pour), pour.made_by ? t("drinks.by", { name: log.person(pour.made_by) }) : ""];
    const evening = data.evenings.find((one) => one.id === pour.evening_id);
    const there = evening ? eveningPath(evening.id) : "";
    const mixed = fromBatch(pour);
    const bottle = pour.batch_id ? batchPath(pour.batch_id) : "";
    return html`
      <div class="card">
        <div class="top">
          <div>
            <h2>${to ? html`<a href=${to} @click=${(ev: MouseEvent) => follow(ev, to)}>${log.name(pour)}</a>` : log.name(pour)}</h2>
            <p class="muted">${[log.versionName(pour), thing?.label ? this.app.catalog.name(thing.ingredient_id) : "", thing?.producer].filter(Boolean).join(" · ")}</p>
            <p class="muted">${facts.filter(Boolean).join(" · ")}</p>
            ${mixed ? html`<p class="muted">${bottle ? html`<a href=${bottle} @click=${(ev: MouseEvent) => follow(ev, bottle)}>${t("batch.from")}</a>` : t("batch.from")}</p>` : nothing}
            ${evening ? html`<p class="muted">${t("evening.partOf")} <a href=${there} @click=${(ev: MouseEvent) => follow(ev, there)}>${eveningName(evening)}</a></p>` : nothing}
          </div>
          ${showGlass(log.glass(pour), 96)}
        </div>
        ${can && me
          ? html`<h3>${t("log.yourRating")}</h3>
              <swizzle-stars .value=${live(log.own(pour))} @rated=${(ev: CustomEvent) => this.app.run(api.ratePour(this.app.hass, pour.id, ev.detail))}></swizzle-stars>`
          : nothing}
        ${others.map(([who, stars]) => html`<p class="other">${log.person(who)} ${starsOf(stars, 18)}</p>`)}
        ${can || pour.photo_ids.length
          ? html`<swizzle-photos .app=${this.app} .of=${"pour"} .idOf=${pour.id} .ids=${pour.photo_ids} .can=${can}></swizzle-photos>`
          : nothing}
      </div>
      ${can ? this.form(pour) : this.told(pour)}
      ${thing ? nothing : this.recipe(pour, can && !mixed)}
      ${this.took(pour)}
      ${can
        ? html`<div class="card">
            <p class="muted">${t("log.deleteHint")}</p>
            <swizzle-delete-button @confirmed=${() => this.deletePour(pour)}></swizzle-delete-button>
          </div>`
        : nothing}
    `;
  }

  /** What somebody else wrote. */
  private told(pour: Pour) {
    if (!pour.for && !pour.notes) return nothing;
    return html`<div class="card">
      ${pour.for ? html`<p>${t("log.forWhom", { name: pour.for })}</p>` : nothing}
      ${pour.notes ? html`<p class="notes">${pour.notes}</p>` : nothing}
    </div>`;
  }

  private form(pour: Pour) {
    const { data, book, log } = this.app;
    const versions = pour.version_id && !fromBatch(pour) ? (book.drink(pour.drink_id)?.versions ?? []) : [];
    const bars = data.bars.filter((bar) => !bar.away || bar.id === pour.bar_id);
    const served = !!log.thing(pour);
    return html`<form class="card" @submit=${this.save}>
      <label>${t("recipe.notes")}<textarea name="notes" rows="3" maxlength="5000" .defaultValue=${pour.notes ?? ""}></textarea></label>
      <label>${t("log.for")}<input name="for" maxlength="80" placeholder=${t("log.forHint")} .defaultValue=${pour.for ?? ""} /></label>
      <div class="pair">
        <label>${t("log.when")}<input name="made_on" type="datetime-local" required .defaultValue=${toField(pour.made_on)} /></label>
        <label>${t(served ? "log.howMany" : "log.howManyDrinks")}<input name="servings" type="number" inputmode="numeric" required min="1" max="100" .defaultValue=${String(pour.servings)} /></label>
      </div>
      <div class="pair">
        ${served
          ? html`<label>${t("log.serving")}
              <select name="serving">
                ${(["glass", "bottle"] as const).map((one) => html`<option value=${one} ?selected=${one === pour.serving}>${t(`log.${one}`)}</option>`)}
              </select>
            </label>`
          : nothing}
        ${versions.length > 1
          ? html`<label>${t("log.version")}
              <select name="version_id">${versions.map((one) => html`<option value=${one.id} ?selected=${one.id === pour.version_id}>${one.name}</option>`)}</select>
            </label>`
          : nothing}
        ${bars.length > 1 && pour.bar_id
          ? html`<label>${t("log.where")}
              <select name="bar_id">${bars.map((one) => html`<option value=${one.id} ?selected=${one.id === pour.bar_id}>${one.name}</option>`)}</select>
            </label>`
          : nothing}
      </div>
      <button class="primary" ?disabled=${this._busy}>${t("common.save")}</button>
    </form>`;
  }

  /** What was done another way than the recipe says, and keeping it. */
  private recipe(pour: Pour, can: boolean) {
    const { book, data, log, canEdit } = this.app;
    const units = data.settings.units;
    const version = book.version(pour.version_id);
    const made = log.made(pour);
    if (!pour.changes && !(can && version)) return nothing;
    const go = (tab: "log" | "drinks", page: string, text: string, first = false) => {
      const path = toPath(tab, page, pour.id);
      return html`<a class="button ${first ? "primary" : ""}" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${text}</a>`;
    };
    return html`<div class="card">
      <h3>${t(pour.changes ? "log.differently" : "log.asRecipe")}</h3>
      ${pour.changes
        ? version && made
          ? html`<ul class="changes">${differences(version, made, book, units).map((change) => html`<li>${change}</li>`)}</ul>`
          : html`<ul class="lines">${lineRows([...pour.changes.lines, ...pour.changes.garnish], book, units)}</ul>`
        : html`<p class="muted">${t("log.differentlyHint")}</p>`}
      <div class="actions">
        ${pour.changes && canEdit && book.drink(pour.drink_id) ? go("drinks", "keep", t("log.keep"), true) : nothing}
        ${can ? go("log", "change", t(pour.changes ? "log.editChanges" : "log.addChanges")) : nothing}
        ${can && pour.changes && version ? html`<button @click=${() => this.put(pour, { changes: null })}>${t("log.noChanges")}</button>` : nothing}
      </div>
    </div>`;
  }

  /** What it lowered at the bar. */
  private took(pour: Pour) {
    const { data, catalog } = this.app;
    const unit = data.settings.units;
    const rows = pour.items_used.flatMap(({ item_id, took }) => {
      const item = data.items.find((one) => one.id === item_id);
      if (!item || !took) return [];
      const much = took.ml !== null ? amountText({ amount: fromMl(took.ml, unit), unit }) : t("log.whole", { count: took.count ?? 0 });
      return [html`<li><span class="amount">${much}</span><span class="what">${itemName(item, catalog)}</span></li>`];
    });
    return rows.length ? html`<div class="card"><h3>${t("log.took")}</h3><ul class="lines">${rows}</ul></div>` : nothing;
  }

  private put(pour: Pour, values: Partial<PourFields>) {
    return this.app.run(api.savePour(this.app.hass, pour.id, values));
  }

  private async save(ev: SubmitEvent) {
    ev.preventDefault();
    const pour = this.app.log.pour(this.pourId);
    if (!pour || this._busy) return;
    const form = new FormData(ev.target as HTMLFormElement);
    // Only what was changed, so the time keeps its seconds and what someone else wrote meanwhile is kept.
    const values: Record<string, unknown> = {};
    const put = (key: keyof PourFields, value: unknown) => {
      if (value !== pour[key]) values[key] = value;
    };
    for (const key of ["notes", "for"] as const) put(key, String(form.get(key)).trim() || null);
    for (const key of ["serving", "version_id", "bar_id"] as const) if (form.has(key)) put(key, form.get(key));
    put("servings", Number(form.get("servings")));
    const at = String(form.get("made_on"));
    if (at !== toField(pour.made_on)) values.made_on = fromField(at);
    this._busy = true;
    const saved = Object.keys(values).length ? await this.put(pour, values) : pour;
    this._busy = false;
    if (saved) this.app.say(t("item.saved"));
  }

  private async deletePour(pour: Pour) {
    const { hass, log, run, say } = this.app;
    const name = log.name(pour);
    if ((await run(api.deletePour(hass, pour.id))) === undefined) return;
    say(t("log.deleted", { name }));
    leavePage("log");
  }

  static styles = [
    shared,
    recipeStyles,
    css`
      .top {
        display: flex;
        gap: 12px;
        margin-bottom: 8px;
      }
      .top > :first-child {
        flex: 1;
        min-width: 0;
      }
      h2 a {
        color: inherit;
        text-decoration-color: var(--secondary-text-color);
        text-underline-offset: 3px;
      }
      p {
        margin: 0 0 4px;
      }
      p a {
        color: var(--primary-color);
      }
      .other {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      swizzle-photos {
        margin-top: 12px;
      }
      .notes {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .changes {
        margin: 0;
        padding-inline-start: 20px;
      }
      .card > .actions {
        margin-top: 12px;
      }
      .card > .muted {
        margin-bottom: 12px;
      }
    `,
  ];
}
define("swizzle-pour-view", PourView);
