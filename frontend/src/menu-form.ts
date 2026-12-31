// Making a menu and changing one (SPEC §4, Menu): its name, what is on it and in which order.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { api, type Menu, type MenuEntry } from "./api";
import type { App } from "./app";
import { drinksIn } from "./collections.ts";
import { define } from "./define";
import { listStyles } from "./drink-parts";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { entryKey, entryOf, onMenu, type OnMenu } from "./menus";
import { ALL } from "./model";
import { leavePage, replacePage, toPath } from "./nav";
import { picture } from "./photo";
import "./picker";
import { shared } from "./styles";

const NEW = "new";

class MenuForm extends LitElement {
  static properties = { app: { attribute: false }, menuId: { attribute: false }, from: { attribute: false }, _entries: { state: true }, _busy: { state: true } };
  app!: App;
  /** "new" for one that isn't there yet. */
  menuId = "";
  /** The collection a new one is made from, by id. */
  from = "";
  _entries: MenuEntry[] = [];
  _busy = false;

  private get menu(): Menu | undefined {
    return this.app.data.menus.find((one) => one.id === this.menuId);
  }

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("menuId") && !changed.has("from")) return;
    this._entries = this.menu ? [...this.menu.entries] : drinksIn(this.source?.drink_ids ?? [], this.app.book).map((drink) => entryOf("version_id", drink.house.id));
  }
  private get source() {
    return this.app.data.collections.find((one) => one.id === this.from);
  }

  render() {
    const { menu } = this;
    if (!menu && this.menuId !== NEW) return html`<div class="card"><p class="muted">${t("menus.gone")}</p></div>`;
    const things = this._entries.map((entry) => onMenu(this.app, entry, ALL));
    // One that is put away is only there to be kept.
    const bars = this.app.data.bars.filter((bar) => !bar.away || bar.id === menu?.bar_id);
    return html`
      <form class="card" id="menu" @submit=${this.save}>
        <h2>${menu?.name ?? t("menus.add")}</h2>
        <label>${t("menus.name")}<input name="name" required maxlength="80" placeholder=${t("menus.nameHint")} .defaultValue=${menu?.name ?? this.source?.name ?? ""} /></label>
        ${bars.length > 1
          ? html`<label>${t("menus.bar")}
              <select name="bar_id">
                <option value="">${t("menus.anyBar")}</option>
                ${bars.map((bar) => html`<option value=${bar.id} ?selected=${bar.id === menu?.bar_id}>${bar.name}</option>`)}
              </select>
              <span class="hint">${t("menus.barHint")}</span>
            </label>`
          : nothing}
        <label class="check">
          <input type="checkbox" name="only_makeable" .defaultChecked=${menu?.only_makeable ?? false} />
          <span>${t("menus.onlyMakeable")}<span class="hint">${t("menus.onlyMakeableHint")}</span></span>
        </label>
        <label>${t("menus.notes")}<textarea name="notes" rows="2" maxlength="5000" .defaultValue=${menu?.notes ?? ""}></textarea><span class="hint">${t("menus.notesHint")}</span></label>
      </form>
      <h2 class="group">${t("menus.what")} <span class="muted">${this._entries.length || ""}</span></h2>
      <div class="card list">
        ${this._entries.length ? things.map((one, index) => (one ? this.row(one, index) : nothing)) : html`<p class="muted none">${t("menus.empty")}</p>`}
      </div>
      <div class="card">
        <swizzle-picker .app=${this.app} .has=${new Set(this._entries.map(entryKey))} @picked=${(ev: CustomEvent<MenuEntry>) => (this._entries = [...this._entries, ev.detail])}></swizzle-picker>
      </div>
      <div class="actions save">
        <button class="primary" form="menu" ?disabled=${this._busy}>${t("common.save")}</button>
        <button type="button" @click=${() => leavePage("menus")}>${t("common.cancel")}</button>
      </div>
    `;
  }

  private row(one: OnMenu, index: number) {
    const versions = one.drink?.versions ?? [];
    const { name } = one;
    return html`<div class="row">
      ${picture(this.app.hass, one.photo, one.glass, IN_LIST)}
      <span class="what">
        <span>${one.drink?.name ?? name}</span>
        ${versions.length > 1
          ? html`<select aria-label=${t("menus.version", { name: one.drink!.name })} @change=${(ev: Event) => this.put(index, entryOf("version_id", (ev.target as HTMLSelectElement).value))}>
              ${versions.map((version) => html`<option value=${version.id} ?selected=${version.id === one.version!.id}>${version.name}</option>`)}
            </select>`
          : nothing}
        ${one.off ? html`<span class="muted">${t("menus.offNow")}</span>` : nothing}
      </span>
      <span class="order">
        <button type="button" class="icon" ?disabled=${index === 0} aria-label=${t("menus.up", { name })} @click=${() => this.move(index, -1)}><ha-icon icon="mdi:arrow-up"></ha-icon></button>
        <button type="button" class="icon" ?disabled=${index === this._entries.length - 1} aria-label=${t("menus.down", { name })} @click=${() => this.move(index, 1)}><ha-icon icon="mdi:arrow-down"></ha-icon></button>
        <button type="button" class="icon" aria-label=${t("menus.remove", { name })} @click=${() => (this._entries = this._entries.filter((_, i) => i !== index))}><ha-icon icon="mdi:close"></ha-icon></button>
      </span>
    </div>`;
  }

  private put(index: number, entry: MenuEntry) {
    this._entries = this._entries.map((one, i) => (i === index ? entry : one));
  }
  private move(index: number, by: number) {
    const next = [...this._entries];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    this._entries = next;
  }

  private save = async (ev: SubmitEvent) => {
    ev.preventDefault();
    if (this._busy) return;
    const form = new FormData(ev.target as HTMLFormElement);
    const { hass, run, say } = this.app;
    const { menu } = this;
    const values = { name: String(form.get("name")).trim(), only_makeable: form.has("only_makeable"), notes: String(form.get("notes")).trim() || null, entries: this._entries, ...(form.has("bar_id") && { bar_id: String(form.get("bar_id")) || null }) };
    this._busy = true;
    const saved = await run(api.saveMenu(hass, values, menu?.id));
    this._busy = false;
    if (!saved) return;
    say(t("menus.saved"));
    if (menu) leavePage("menus");
    else replacePage(toPath("menus", "menu", saved.id));
  };

  static styles = [
    shared,
    listStyles,
    css`
      h2 {
        margin-bottom: 12px;
        overflow-wrap: anywhere;
      }
      .group {
        margin: 20px 4px 8px;
      }
      .none {
        margin: 0;
        padding: 16px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .icon {
        flex: none;
        width: 40px;
        padding: 0;
        border: 0;
      }
      .order {
        flex: none;
        display: flex;
      }
      .list .row {
        padding-inline-end: 4px;
      }
      .save {
        margin-bottom: 12px;
      }
      @media (max-width: 420px) {
        .order .icon {
          width: 36px;
        }
      }
    `,
  ];
}
define("swizzle-menu-form", MenuForm);
