// One item: everything there is to say about it, and moving it to another bar.

import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { api, STATUSES, type Item, type ItemFields, type Status } from "./api";
import type { App } from "./app";
import { define } from "./define";
import "./delete-button";
import { drawGlass } from "./glass-view";
import { t } from "./i18n/index.ts";
import { ingredientOptions } from "./ingredient-select";
import { glassOptions } from "./recipe-parts";
import { fieldsFor, itemName } from "./model";
import { leavePage } from "./nav";
import { OTHER } from "./recipes";
import { shared } from "./styles";

const SHARED = "shared";

class ItemView extends LitElement {
  static properties = {
    app: { attribute: false },
    itemId: { attribute: false },
    _ingredient: { state: true },
    _status: { state: true },
    _glass: { state: true },
    _to: { state: true },
    _busy: { state: true },
  };
  app!: App;
  itemId = "";
  /** Chosen but not saved yet: the fields shown follow it. */
  _ingredient = "";
  _status: Status = "have";
  /** "" follows the style. */
  _glass = "";
  _to = "";
  _busy = false;

  private get item(): Item | undefined {
    return this.app.data.items.find((item) => item.id === this.itemId);
  }

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("itemId")) return;
    this._ingredient = this.item?.ingredient_id ?? "";
    this._status = this.item?.status ?? "have";
    this._glass = this.item?.glass ?? "";
    this._to = "";
  }

  render() {
    const item = this.item;
    const { data, catalog, canEdit } = this.app;
    if (!item) return html`<div class="card"><p class="muted">${t("item.gone")}</p></div>`;
    const kind = catalog.get(this._ingredient)?.kind ?? "other";
    const show = fieldsFor(kind);
    const text = (key: "label" | "producer", label: string, hint = "") =>
      html`<label>${label}<input name=${key} maxlength="80" placeholder=${hint} .defaultValue=${item[key] ?? ""} /></label>`;
    const day = (key: "bought_on" | "opened_on" | "best_before", label: string) =>
      html`<label>${label}<input type="date" name=${key} .defaultValue=${item[key] ?? ""} /></label>`;
    const number = (key: "vintage" | "count" | "spares" | "abv", label: string, more: { min?: number; max: number; step?: string; hint?: string; placeholder?: string }) =>
      html`<label>${label}
        <input type="number" inputmode="decimal" name=${key} min=${more.min ?? 0} max=${more.max} step=${more.step ?? "1"} placeholder=${more.placeholder ?? ""}
          .defaultValue=${String(item[key] ?? "")} />
        ${more.hint ? html`<span class="hint">${more.hint}</span>` : nothing}
      </label>`;
    const usual = catalog.get(this._ingredient)?.abv;
    return html`
      <form class="card" @submit=${this.save}>
        <h2>${itemName(item, catalog)}</h2>
        <fieldset ?disabled=${!canEdit}>
          <div class="field">${t("item.status")}
            <div class="choices status" role="group" aria-label=${t("item.status")}>
              ${STATUSES.map(
                (status) => html`<button type="button" aria-pressed=${this._status === status} @click=${() => (this._status = status)}>${t(`bar.${status}`)}</button>`,
              )}
            </div>
          </div>
          ${show.label || item.label ? text("label", t("item.label"), t("item.labelHint")) : nothing}
          <label>${t("item.ingredient")}
            <select name="ingredient_id" @change=${(ev: Event) => (this._ingredient = (ev.target as HTMLSelectElement).value)}>
              ${ingredientOptions(catalog, this._ingredient)}
            </select>
          </label>
          <div class="pair">
            ${show.maker || item.producer ? text("producer", t("item.producer")) : nothing}
            ${show.vintage || item.vintage ? number("vintage", t("item.vintage"), { min: 1800, max: 2200 }) : nothing}
          </div>
          <div class="pair">
            ${show.count || item.count !== null ? number("count", t("item.count"), { max: 9999, hint: t("item.countHint") }) : nothing}
            ${show.spares || item.spares ? number("spares", t("item.spares"), { max: 999 }) : nothing}
            <label>${t("item.place")}
              <select name="location">
                <option value="">${t("common.none")}</option>
                ${data.settings.locations.map((place) => html`<option value=${place.id} ?selected=${place.id === item.location}>${place.name}</option>`)}
              </select>
            </label>
          </div>
          <div class="pair">
            ${day("bought_on", t("item.bought"))}
            ${show.opened || item.opened_on ? day("opened_on", t("item.opened")) : nothing}
            ${day("best_before", t("item.bestBefore"))}
          </div>
          ${show.abv ? number("abv", t("item.abv"), { max: 100, step: "0.1", placeholder: usual == null ? "" : String(usual) }) : nothing}
          ${show.serve || item.serve
            ? html`<label class="check">
                <input type="checkbox" name="serve" .defaultChecked=${item.serve} />
                <span>${t("item.serve")}<span class="hint">${t("item.serveHint")}</span></span>
              </label>`
            : nothing}
          ${catalog.glass(this._ingredient) || item.glass ? this.glassField(item) : nothing}
          <label>${t("item.notes")}<textarea name="notes" rows="3" maxlength="2000" .defaultValue=${item.notes ?? ""}></textarea></label>
        </fieldset>
        ${canEdit ? html`<button class="primary" ?disabled=${this._busy}>${t("common.save")}</button>` : nothing}
      </form>
      ${canEdit && data.bars.length > 1 ? this.moveForm(item) : nothing}
      ${canEdit
        ? html`<div class="card">
            <p class="muted">${t("item.deleteHint")}</p>
            <swizzle-delete-button @confirmed=${() => this.deleteItem(item)}></swizzle-delete-button>
          </div>`
        : nothing}
    `;
  }

  /** What it is served in (SPEC §4b): as its style says, or a glass of its own. */
  private glassField(item: Item) {
    const { catalog, book } = this.app;
    const usual = catalog.glass(this._ingredient);
    const glass = this._glass || usual;
    const standIn = book.standIn(glass);
    return html`<div class="glassfield">
        ${drawGlass(glass, 120)}
        <label>${t("item.glass")}
          <select name="glass" @change=${(ev: Event) => (this._glass = (ev.target as HTMLSelectElement).value)}>
            <option value="" ?selected=${!this._glass}>${t("item.glassAuto", { glass: book.glassName(usual) })}</option>
            ${glassOptions(book, this._glass)}
          </select>
          ${standIn ? html`<span class="hint">${t("recipe.standIn", { glass: book.glassName(standIn) })}</span>` : nothing}
        </label>
      </div>
      ${this._glass === OTHER
        ? html`<label>${t("edit.glassText")}<input name="glass_text" required maxlength="80" .defaultValue=${item.glass_text ?? ""} /></label>`
        : this._glass && this.app.canEdit
          ? html`<label class="check"><input type="checkbox" name="every" /><span>${t("item.glassEvery", { name: catalog.name(this._ingredient) })}</span></label>`
          : nothing}`;
  }

  private async save(ev: SubmitEvent) {
    ev.preventDefault();
    const item = this.item;
    if (!item || this._busy) return;
    const form = new FormData(ev.target as HTMLFormElement);
    // Only what the form shows and the user changed, so a field someone else changed meanwhile is kept.
    const values: Record<string, unknown> = {};
    const put = (key: keyof ItemFields, value: unknown) => {
      if (value !== item[key]) values[key] = value;
    };
    for (const key of ["label", "producer", "notes", "bought_on", "opened_on", "best_before", "location"] as const)
      if (form.has(key)) put(key, String(form.get(key)).trim() || null);
    for (const key of ["vintage", "count", "abv"] as const) if (form.has(key)) put(key, form.get(key) === "" ? null : Number(form.get(key)));
    if (form.has("spares")) put("spares", Number(form.get("spares")));
    put("ingredient_id", this._ingredient);
    if ((ev.target as HTMLFormElement).elements.namedItem("serve")) put("serve", form.has("serve"));
    put("status", this._status);
    const { hass, run, say } = this.app;
    const every = form.has("every");
    put("glass", every ? null : this._glass || null);
    if (this._glass === OTHER) {
      put("glass_text", String(form.get("glass_text")).trim());
      if ("glass_text" in values) values.glass = OTHER;
      else if ("glass" in values) values.glass_text = item.glass_text;
    }
    this._busy = true;
    if (every && (await run(api.setGlass(hass, this._ingredient, this._glass))) === undefined) {
      this._busy = false;
      return;
    }
    const saved = Object.keys(values).length ? await run(api.saveItem(hass, item.id, values)) : item;
    this._busy = false;
    if (!saved) return;
    say(t("item.saved"));
    leavePage("bar");
  }

  private moveForm(item: Item) {
    const { data } = this.app;
    const places = [...data.bars.filter((bar) => bar.id !== item.bar_id), ...(item.bar_id === null ? [] : [null])];
    const counted = item.count !== null;
    const most = counted ? item.count! - 1 : item.spares;
    return html`<form class="card" @submit=${this.move}>
      <h2>${t("item.move")}</h2>
      <div class="pair">
        <label>${t("item.moveTo")}
          <select name="to">
            ${places.map((bar) => html`<option value=${bar?.id ?? SHARED}>${bar?.name ?? t("common.shared")}</option>`)}
          </select>
        </label>
        ${most > 0
          ? html`<label>${t("item.moveHow")}
              <select name="quantity">
                <option value="">${t("item.moveAll")}</option>
                ${Array.from({ length: Math.min(most, 50) }, (_, i) => i + 1).map(
                  (count) => html`<option value=${count}>${t(counted ? "item.moveCount" : "item.moveSpares", { count })}</option>`,
                )}
              </select>
            </label>`
          : nothing}
      </div>
      <button ?disabled=${this._busy}>${t("item.move")}</button>
    </form>`;
  }

  private async move(ev: SubmitEvent) {
    ev.preventDefault();
    const item = this.item;
    if (!item || this._busy) return;
    const form = new FormData(ev.target as HTMLFormElement);
    const to = form.get("to") === SHARED ? null : String(form.get("to"));
    const quantity = Number(form.get("quantity") ?? 0) || undefined;
    const { hass, data, catalog, run, say } = this.app;
    const name = itemName(item, catalog);
    this._busy = true;
    const moved = await run(api.moveItem(hass, item.id, to, quantity));
    this._busy = false;
    if (!moved) return;
    say(to === null ? t("item.nowShared", { name }) : t("item.moved", { name, bar: data.bars.find((bar) => bar.id === to)?.name }));
    leavePage("bar");
  }

  private async deleteItem(item: Item) {
    const { hass, catalog, run, say } = this.app;
    const name = itemName(item, catalog);
    if ((await run(api.deleteItem(hass, item.id))) === undefined) return;
    say(t("item.deleted", { name }));
    leavePage("bar");
  }

  static styles = [
    shared,
    css`
      h2 {
        margin-bottom: 12px;
        overflow-wrap: anywhere;
      }
      fieldset {
        border: 0;
        margin: 0;
        padding: 0;
        min-width: 0;
      }
      .glassfield {
        display: flex;
        align-items: flex-end;
        gap: 12px;
      }
      .glassfield svg {
        flex: none;
        margin-bottom: 14px;
      }
      .glassfield label {
        flex: 1;
        min-width: 0;
      }
      .status {
        margin-top: 6px;
      }
      .muted {
        margin: 0 0 12px;
      }
    `,
  ];
}
define("swizzle-item-view", ItemView);
