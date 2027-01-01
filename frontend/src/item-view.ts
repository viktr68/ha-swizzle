// One item: everything there is to say about it, and moving it to another bar. Also the form for something
// that turns out to be there after all: `newId` is what, `at` the bar.

import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import "./amount-card";
import { api, STATUSES, type Item, type ItemFields, type Status } from "./api";
import type { App } from "./app";
import { define } from "./define";
import "./delete-button";
import { rememberedBar } from "./device.ts";
import { listStyles } from "./drink-parts";
import { showGlass } from "./glass-view";
import { beginText, reason } from "./freshness.ts";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { keepsFields, keepsFrom } from "./keeps";
import { itemPic, picStyles } from "./ingredient-pic";
import { ingredientOptions } from "./ingredient-select";
import { glassOptions } from "./recipe-parts";
import { leadPicture, leadStyles, morePhotos } from "./lead-picture";
import { showInLog } from "./log-view";
import { itemsLike } from "./like";
import { dayOf } from "./log";
import { ALL, fieldsFor, inUse, isMeasured, itemName, nowThere, stock } from "./model";
import { makePath } from "./labels";
import { follow, ingredientPath, leavePage, toPath } from "./nav";
import { picture } from "./photo";
import { beginItem, canPour, logServed, pastPours, pourStyles, usualServing } from "./pour-parts";
import { OTHER } from "./recipes";
import { addToList, offersList } from "./shopping-list";
import { spareOffer, statusButtons, statusStyles } from "./status-parts";
import { coldFields, coldFrom } from "./serve-fields";
import { degreesOf } from "./serving.ts";
import { shared } from "./styles";
import "./temperature";
import { WAYS, wayName, waysText } from "./ways.ts";

const SHARED = "shared";

class ItemView extends LitElement {
  static properties = {
    app: { attribute: false },
    itemId: { attribute: false },
    newId: { attribute: false },
    at: { attribute: false },
    _ingredient: { state: true },
    _status: { state: true },
    _glass: { state: true },
    _serve: { state: true },
    _unmixed: { state: true },
    _ways: { state: true },
    _to: { state: true },
    _busy: { state: true },
  };
  app!: App;
  itemId = "";
  newId = "";
  at = "";
  private _new?: { item: Item; again?: Item };
  /** Chosen but not saved yet: the fields shown follow it. The status only for something new. */
  _ingredient = "";
  _status: Status = "have";
  /** "" follows the style. */
  _glass = "";
  _serve = false;
  _unmixed = false;
  /** Null follows the style. */
  _ways: string[] | null = null;
  _to = "";
  _busy = false;

  private get item(): Item | undefined {
    return this.newId ? this._new?.item : this.app.data.items.find((item) => item.id === this.itemId);
  }

  protected willUpdate(changed: PropertyValues) {
    const { data, catalog, ready } = this.app;
    const other = changed.has("itemId") || changed.has("newId") || changed.has("at");
    if (other && this.newId) {
      const bar = data.bars.some((one) => one.id === this.at) ? this.at : ready.pick(rememberedBar());
      this._new = nowThere(data, catalog, this.newId, bar === ALL ? inUse(data)[0].id : bar, dayOf(new Date().toISOString()));
    }
    if (!other) return;
    this._status = this.item?.status ?? "have";
    this._ingredient = this.item?.ingredient_id ?? "";
    this._glass = this.item?.glass ?? "";
    this._serve = this.item?.serve ?? false;
    this._unmixed = this.item?.unmixed ?? false;
    this._ways = this.item?.ways ?? null;
    this._to = "";
  }

  render() {
    const item = this.item;
    const { data, catalog, canEdit, log } = this.app;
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
    const isNew = !!this.newId;
    const bars = isNew && !this._new?.again && inUse(data).length > 1 ? data.bars.filter((bar) => !bar.away || bar.id === item.bar_id) : [];
    const past = isNew ? [] : log.ofThing(item);
    const label = makePath({ kind: "item", id: item.id });
    return html`
      ${isNew ? nothing : this.now(item)}
      ${!isNew && item.serve && canPour(this.app, item) ? this.pourButtons(item) : nothing}
      ${isNew ? nothing : html`<swizzle-item-temperature card .app=${this.app} .place=${item.status === "out" ? null : item.location} .item=${item}></swizzle-item-temperature>`}
      ${this.freshness(item)}
      <form class="card" @submit=${this.save}>
        ${isNew ? html`<h2>${itemName(item, catalog)}</h2>` : nothing}
        <fieldset ?disabled=${!canEdit}>
          ${bars.length
            ? html`<label>${t("add.to")}
                <select name="bar">
                  ${bars.map((bar) => html`<option value=${bar.id} ?selected=${bar.id === item.bar_id}>${bar.name}</option>`)}
                  <option value=${SHARED}>${t("common.shared")}</option>
                </select>
              </label>`
            : nothing}
          ${isNew
            ? html`<div class="field">${t("item.status")}
                <div class="choices" role="group" aria-label=${t("item.status")}>
                  ${STATUSES.map((status) => html`<button type="button" aria-pressed=${this._status === status} @click=${() => (this._status = status)}>${t(`bar.${status}`)}</button>`)}
                </div>
              </div>`
            : nothing}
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
          ${keepsFields(catalog, this._ingredient, item.homemade && item.ingredient_id === this._ingredient)}
          ${coldFields(catalog, this._ingredient, degreesOf(this.app.hass))}
          ${show.abv ? number("abv", t("item.abv"), { max: 100, step: "0.1", placeholder: usual == null ? "" : String(usual) }) : nothing}
          ${!isNew && (show.serve || item.serve)
            ? html`<label class="check">
                <input type="checkbox" name="serve" .checked=${live(this._serve)} @change=${(ev: Event) => this.serve((ev.target as HTMLInputElement).checked)} />
                <span>${t("item.serve")}${this._unmixed ? nothing : html`<span class="hint">${t("item.serveHint")}</span>`}</span>
              </label>
              ${this._serve ? this.waysField() : nothing}
              <label class="check">
                <input type="checkbox" name="unmixed" .checked=${live(this._unmixed)} @change=${(ev: Event) => this.keepOut((ev.target as HTMLInputElement).checked)} />
                <span>${t("item.unmixed")}<span class="hint">${t("item.unmixedHint")}</span></span>
              </label>`
            : nothing}
          ${show.serve || item.serve || item.off_menu
            ? html`<label class="check">
                <input type="checkbox" name="off_menu" .defaultChecked=${item.off_menu} />
                <span>${t("menus.offMenu")}<span class="hint">${t("menus.offMenuHint")}</span></span>
              </label>`
            : nothing}
          ${catalog.glass(this._ingredient) || item.glass ? this.glassField(item) : nothing}
          <label>${t("item.notes")}<textarea name="notes" rows="3" maxlength="2000" .defaultValue=${item.notes ?? ""}></textarea></label>
        </fieldset>
        ${canEdit
          ? html`<div class="actions">
              <button class="primary" ?disabled=${this._busy}>${t(isNew ? "bar.add" : "common.save")}</button>
              ${!isNew && offersList(this.app, item.status)
                ? html`<button type="button" @click=${() => addToList(this.app, { item_ids: [item.id] })}><ha-icon icon="mdi:cart-plus"></ha-icon>${t("shopping.add")}</button>`
                : nothing}
            </div>`
          : nothing}
      </form>
      ${!isNew && isMeasured(catalog.get(item.ingredient_id)?.kind) ? html`<swizzle-amount-card .app=${this.app} .item=${item}></swizzle-amount-card>` : nothing}
      ${pastPours(this.app, past, past.length ? log.what(past[0]) : "", showInLog)}
      ${!isNew && item.serve ? this.alike(item) : nothing}
      ${!isNew && canEdit && data.bars.length > 1 ? this.moveForm(item) : nothing}
      ${isNew ? nothing : html`<a class="button label" href=${label} @click=${(ev: MouseEvent) => follow(ev, label)}><ha-icon icon="mdi:qrcode"></ha-icon>${t("labels.make")}</a>`}
      ${canEdit && !isNew
        ? html`<div class="card">
            <p class="muted">${t("item.deleteHint")}</p>
            <swizzle-delete-button @confirmed=${() => this.deleteItem(item)}></swizzle-delete-button>
          </div>`
        : nothing}
    `;
  }

  /** The picture, and then have, low or out in one tap: this is the page a label on the bottle opens (SPEC §7c). */
  private now(item: Item) {
    const { catalog, data, hass } = this.app;
    const path = ingredientPath(item.ingredient_id);
    const bar = data.bars.length > 1 ? (data.bars.find((one) => one.id === item.bar_id)?.name ?? t("common.shared")) : "";
    const place = data.settings.locations.find((one) => one.id === item.location)?.name;
    const where = [bar, place].filter(Boolean).join(" · ");
    const how = item.serve ? [waysText(this.app.ready.ways(item)), item.unmixed ? t("item.isUnmixed") : ""].filter(Boolean).join(" · ") : "";
    const lead = leadPicture(this.app, "item", item.id, item.photo_ids, item.ingredient_id);
    return html`<div class="card now">
      ${lead}
      <div class="is">
        ${lead === nothing ? itemPic(hass, catalog, item, IN_LIST) : nothing}
        <div>
          <h2>${itemName(item, catalog)}</h2>
          <p class="muted"><a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${item.label ? catalog.name(item.ingredient_id) : t("ingredients.about")}</a>${where ? ` · ${where}` : ""}</p>
          ${how ? html`<p class="muted">${how}</p>` : nothing}
          ${catalog.get(item.ingredient_id)?.homemade ? html`<p class="muted"><a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${t("homemade.recipe")}</a></p>` : nothing}
        </div>
      </div>
      ${statusButtons(this.app, item)}
      ${spareOffer(this.app, item)}
      ${morePhotos(this.app, "item", item.id, item.photo_ids)}
    </div>`;
  }

  /** What else there is at home like it (SPEC §7c). */
  private alike(item: Item) {
    const { catalog, data, hass, ready } = this.app;
    const served = new Set(ready.served(ALL).flatMap(({ items }) => items.map((one) => one.id)));
    const some = itemsLike(item, data.items.filter((one) => served.has(one.id)), catalog);
    if (!some.length) return nothing;
    return html`<div class="card list alike">
      <h3>${t("like.title")}</h3>
      <p class="muted">${t("like.onHand")}</p>
      ${some.map(({ one, why }) => {
        const path = toPath("bar", "item", one.id);
        return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
          ${picture(hass, catalog.cover(one), one.glass ?? catalog.glass(one.ingredient_id), IN_LIST)}
          <span class="what"><span>${itemName(one, catalog)}</span><span class="muted">${why}</span></span>
        </a>`;
      })}
    </div>`;
  }

  /** What there is to say about how old it is, and one tap for when it was opened or bought (SPEC §6b). */
  private freshness(item: Item) {
    const { data, catalog, canEdit, hass, run } = this.app;
    const fresh = data.fresh[item.id];
    const begin = canEdit ? beginText(item, fresh, catalog) : undefined;
    if (!fresh?.state && !begin) return nothing;
    return html`<div class="card fresh">
      ${fresh?.state
        ? html`<p><ha-icon icon="mdi:clock-alert-outline"></ha-icon><span>${t(fresh.state === "past" ? "fresh.past" : "fresh.close", { reason: reason(item, fresh, catalog) })}</span></p>
            <p class="muted">${t("fresh.hint")}</p>`
        : nothing}
      ${fresh?.state && item.not_first ? html`<p class="muted">${t("fresh.isDismissed")}</p>` : nothing}
      <div class="actions">
        ${begin ? html`<button ?disabled=${this._busy} @click=${() => beginItem(this.app, item, begin)}>${begin}</button>` : nothing}
        ${fresh?.state && item.not_first && canEdit ? html`<button @click=${() => run(api.saveItem(hass, item.id, { not_first: false }))}>${t("fresh.undismiss")}</button>` : nothing}
      </div>
    </div>`;
  }

  /** Logging it, the usual way first. */
  private pourButtons(item: Item) {
    const usual = usualServing(this.app, item);
    const ways = usual === "bottle" ? (["bottle", "glass"] as const) : (["glass", "bottle"] as const);
    return html`<div class="actions pour">
      ${ways.map((serving) => html`<button class=${serving === usual ? "primary" : ""} ?disabled=${this._busy} @click=${() => this.pour(item, serving)}>${t(serving === "bottle" ? "log.logBottle" : "log.logGlass")}</button>`)}
    </div>`;
  }
  private async pour(item: Item, serving: "glass" | "bottle") {
    this._busy = true;
    await logServed(this.app, item, this.app.ready.pick(rememberedBar()), serving);
    this._busy = false;
  }

  /** What is kept out of drinks is served as it is, or it would be for nothing at all: as bars.py has it. */
  private serve(on: boolean) {
    this._serve = on;
    if (!on) this._unmixed = false;
  }
  private keepOut(on: boolean) {
    this._unmixed = on;
    if (on) this._serve = true;
  }

  /** How it is served as it is (SPEC §4a), where there is a choice: what is usual is marked until it is changed. */
  private waysField() {
    const usual = this.app.catalog.ways(this._ingredient);
    if (!usual.length && !this._ways) return nothing;
    const chosen = this._ways ?? usual;
    const pick = (way: string) => {
      const ways = WAYS.filter((one) => chosen.includes(one) !== (one === way));
      this._ways = ways.join() === usual.join() ? null : ways;
    };
    return html`<div class="field">${t("item.ways")}
      <div class="choices" role="group" aria-label=${t("item.ways")}>
        ${WAYS.map((way) => html`<button type="button" aria-pressed=${chosen.includes(way)} @click=${() => pick(way)}>${wayName(way)}</button>`)}
      </div>
    </div>`;
  }

  /** What it is served in (SPEC §4b): as its style says, or a glass of its own. */
  private glassField(item: Item) {
    const { catalog, book } = this.app;
    const usual = catalog.glass(this._ingredient);
    const glass = this._glass || usual;
    const standIn = book.standIn(glass);
    return html`<div class="glassfield">
        ${showGlass(glass, 120)}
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
    if ((ev.target as HTMLFormElement).elements.namedItem("serve")) {
      put("serve", this._serve);
      put("unmixed", this._unmixed);
      if (JSON.stringify(this._ways) !== JSON.stringify(item.ways)) values.ways = this._ways;
    }
    if ((ev.target as HTMLFormElement).elements.namedItem("off_menu")) put("off_menu", form.has("off_menu"));
    if (this.newId) put("status", this._status);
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
    const keeps = keepsFrom(form, this.app.catalog, this._ingredient);
    if (keeps !== undefined && (await run(api.setFresh(hass, this._ingredient, keeps))) === undefined) {
      this._busy = false;
      return;
    }
    const cold = coldFrom(form, this.app.catalog, this._ingredient, degreesOf(hass));
    if (cold !== undefined && (await run(api.setServing(hass, this._ingredient, cold))) === undefined) {
      this._busy = false;
      return;
    }
    if (this.newId) return this.add(item, values, form);
    const saved = Object.keys(values).length ? await run(api.saveItem(hass, item.id, values)) : item;
    this._busy = false;
    if (!saved) return;
    say(t("item.saved"));
    leavePage("bar");
  }

  /** What was missing is there: saved as a new item, or as the one that had run out, bought again. */
  private async add(item: Item, values: Partial<ItemFields>, form: FormData) {
    const { hass, catalog, run, say } = this.app;
    const again = this._new?.again;
    const bar = form.has("bar") ? String(form.get("bar")) : item.bar_id;
    const saved = again
      ? (await run(api.setStatus(hass, again.id, "have"))) && (await run(api.saveItem(hass, again.id, { bought_on: item.bought_on, ...values })))
      : await run(api.addItem(hass, { ingredient_id: item.ingredient_id, status: item.status, ...(item.bought_on && { bought_on: item.bought_on }), ...values, bar_id: bar === SHARED ? null : bar }));
    this._busy = false;
    if (!saved) return;
    const before = again && { ...stock(again), ...Object.fromEntries(Object.keys(values).map((key) => [key, again[key as keyof ItemFields]])) };
    say(t("add.added", { name: itemName(saved, catalog) }), () => void (before ? run(api.saveItem(hass, saved.id, before)) : run(api.deleteItem(hass, saved.id))));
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
    listStyles,
    pourStyles,
    statusStyles,
    picStyles,
    leadStyles,
    css`
      .is {
        display: flex;
        gap: 12px;
      }
      .is div {
        flex: 1;
        min-width: 0;
      }
      .is a {
        color: var(--primary-color);
      }
      .now h2 {
        margin-bottom: 4px;
      }
      .now .status {
        width: fit-content;
      }
      .now .spare {
        margin-top: 8px;
      }
      .now .status button {
        min-width: 72px;
        min-height: 44px;
      }
      .alike h3 {
        margin: 0;
        padding: 16px 16px 0;
      }
      .alike p {
        margin: 0;
        padding: 0 16px 8px;
      }
      .pour {
        margin-bottom: 12px;
      }
      .fresh p {
        display: flex;
        gap: 8px;
        margin: 0 0 8px;
      }
      .fresh ha-icon {
        flex: none;
        --mdc-icon-size: 22px;
        color: var(--warning-color, #b45309);
      }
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
      .glassfield img {
        margin-bottom: 14px;
      }
      .glassfield label {
        flex: 1;
        min-width: 0;
      }
      .field .choices {
        margin-top: 6px;
      }
      .label {
        margin-bottom: 12px;
      }
      .muted {
        margin: 0 0 12px;
      }
    `,
  ];
}
define("swizzle-item-view", ItemView);
