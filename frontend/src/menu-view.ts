// A menu's page (SPEC §7): what is on it at the bar looked at, and what it takes for a number of guests.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { api, type Menu } from "./api";
import type { App } from "./app";
import { bottleLine } from "./batch-parts";
import { define } from "./define";
import "./delete-button";
import { listStyles, stateLine, stateStyles } from "./drink-parts";
import { startEvening } from "./evening-form";
import { openGuestPage } from "./guest-view";
import { IN_LIST } from "./glass-view";
import { language, t } from "./i18n/index.ts";
import { menuChoice, pickMenuBar } from "./menu-bar.ts";
import { aboutOf, groupName, menuGroups, type OnMenu } from "./menus";
import { ALL } from "./model";
import { follow, leavePage, toPath } from "./nav";
import "./needs";
import { numberField, numberStyles } from "./number-field";
import { picture } from "./photo";
import { shared } from "./styles";

/** How many guests it was last worked out for. Kept while the panel is open. */
let lastGuests = 6;

class MenuView extends LitElement {
  static properties = {
    app: { attribute: false },
    menuId: { attribute: false },
    _guests: { state: true },
    _own: { state: true },
    _open: { state: true },
  };
  app!: App;
  menuId = "";
  _guests = lastGuests;
  /** Those of which there are to be more or fewer than one for each guest, by version. */
  _own: Record<string, number> = {};
  /** The part for guests is unfolded. */
  _open = false;

  private get menu(): Menu | undefined {
    return this.app.data.menus.find((one) => one.id === this.menuId);
  }

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("menuId")) this._own = {};
  }

  render() {
    const { menu, app } = this;
    if (!menu) return html`<div class="card"><p class="muted">${t("menus.gone")}</p></div>`;
    const { canEdit, ready } = app;
    const choice = menuChoice(menu, ready);
    const groups = menuGroups(app, menu, choice);
    const prepare = toPath("menus", "plan-edit", "new", menu.id);
    const go = (icon: string, text: string, ...page: string[]) => {
      const path = toPath("menus", ...page, menu.id);
      return html`<a class="button" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}><ha-icon .icon=${icon}></ha-icon>${text}</a>`;
    };
    return html`
      ${ready.used.length > 1
        ? html`<div class="choices pick" role="group" aria-label=${t("tonight.which")}>
            ${ready.used.map((bar) => html`<button aria-pressed=${bar.id === choice} @click=${() => this.pick(bar.id)}><ha-icon .icon=${bar.icon}></ha-icon>${bar.name}</button>`)}
            <button aria-pressed=${choice === ALL} @click=${() => this.pick(ALL)}>${t("tonight.all")}</button>
          </div>`
        : nothing}
      <div class="card">
        <h2>${menu.name}</h2>
        ${menu.notes ? html`<p class="notes">${menu.notes}</p>` : nothing}
        <div class="actions">
          ${canEdit ? html`<button class="primary" @click=${() => openGuestPage({ bar_id: this.bar(choice), menu_id: menu.id })}><ha-icon icon="mdi:qrcode"></ha-icon>${t("guestHost.title")}</button>` : nothing}
          ${canEdit ? html`<button @click=${() => startEvening({ bar_id: this.bar(choice), menu_id: menu.id })}><ha-icon icon="mdi:party-popper"></ha-icon>${t("evening.start")}</button>` : nothing}
          ${canEdit ? html`<a class="button" href=${prepare} @click=${(ev: MouseEvent) => follow(ev, prepare)}><ha-icon icon="mdi:clipboard-check-outline"></ha-icon>${t("plan.prepare")}</a>` : nothing}
          ${groups.length ? go("mdi:printer", t("print.print"), "print") : nothing}
          ${canEdit ? go("mdi:pencil", t("menus.edit"), "edit") : nothing}
        </div>
      </div>
      ${groups.length ? nothing : html`<div class="card"><p class="muted">${t("menus.empty")}</p></div>`}
      ${groups.map(
        ({ group, things }) => html`<h2 class="group">${groupName(group)} <span class="muted">${things.length}</span></h2>
          <div class="card list">${things.map((one) => this.thing(one, choice))}</div>`,
      )}
      ${groups[0]?.group === "drink" ? this.forGuests(groups[0].things, choice) : nothing}
      ${canEdit
        ? html`<div class="card"><swizzle-delete-button text=${t("menus.delete")} @confirmed=${() => this.deleteMenu(menu)}></swizzle-delete-button></div>`
        : nothing}
    `;
  }

  private pick(choice: string) {
    pickMenuBar(this.menu!, this.app.ready.used, choice);
    this.requestUpdate();
  }

  /** One bar: a guest page and an evening are always at one. */
  private bar(choice: string): string {
    return choice === ALL ? this.app.ready.used[0].id : choice;
  }

  private thing(one: OnMenu, choice: string) {
    const path = one.drink ? toPath("drinks", "drink", one.drink.id) : one.item ? toPath("bar", "item", one.item.id) : "";
    const about = aboutOf(one, this.app.catalog);
    const state = one.bottle
      ? bottleLine(this.app, one.bottle.batch)
      : one.found
      ? stateLine(this.app, one.found, choice)
      : one.can
        ? html`<span class="state ready"><ha-icon icon=${one.fetch ? "mdi:walk" : "mdi:check-circle"}></ha-icon><span>${one.fetch ? t("menus.fetch", { bar: one.fetch.name }) : t("menus.there")}</span></span>`
        : html`<span class="state short"><ha-icon icon="mdi:cart-outline"></ha-icon><span>${t("menus.out")}</span></span>`;
    const inside = html`${picture(this.app.hass, one.photo, one.glass, IN_LIST)}
      <span class="what">
        <span>${one.name}</span>
        ${about ? html`<span class="muted">${about.charAt(0).toLocaleUpperCase(language()) + about.slice(1)}</span>` : nothing}
        ${state}
        ${one.off ? html`<span class="state"><ha-icon icon="mdi:eye-off-outline"></ha-icon><span>${t("menus.offNow")}</span></span>` : nothing}
      </span>`;
    return path ? html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${inside}</a>` : html`<div class="row">${inside}</div>`;
  }

  // --- For guests ---------------------------------------------------------------

  private wanted(drinks: OnMenu[]): { version_id: string; servings: number }[] {
    return drinks.map(({ version }) => ({ version_id: version!.id, servings: this._own[version!.id] ?? this._guests })).filter((one) => one.servings > 0);
  }

  private forGuests(drinks: OnMenu[], choice: string) {
    const { used } = this.app.ready;
    const [bar, wanted] = [this.bar(choice), this.wanted(drinks)];
    return html`<details class="card" ?open=${this._open} @toggle=${(ev: Event) => (this._open = (ev.target as HTMLDetailsElement).open)}>
      <summary>${t("menus.forGuests")}</summary>
      <p class="muted">${t("menus.forGuestsHint")}</p>
      ${numberField(t("menus.guests"), this._guests, (n) => ((this._guests = lastGuests = n), (this._own = {})), { shown: t("menus.guests"), min: 1 })}
      ${choice === ALL && used.length > 1
        ? html`<label>${t("menus.atBar")}
            <select @change=${(ev: Event) => this.pick((ev.target as HTMLSelectElement).value)}>${used.map((bar) => html`<option value=${bar.id}>${bar.name}</option>`)}</select>
          </label>`
        : nothing}
      <div class="numbers">
        ${drinks.map((one) => numberField(t("menus.howMany", { name: one.name }), this._own[one.key] ?? this._guests, (n) => (this._own = { ...this._own, [one.key]: n }), { shown: one.name }))}
      </div>
      ${this._open
        ? html`<swizzle-needs .app=${this.app} .barId=${bar} .question=${JSON.stringify([bar, wanted])} .ask=${() => api.planMenu(this.app.hass, bar, wanted)}></swizzle-needs>`
        : nothing}
    </details>`;
  }

  private async deleteMenu(menu: Menu) {
    const { hass, run, say } = this.app;
    if ((await run(api.deleteMenu(hass, menu.id))) === undefined) return;
    say(t("menus.deleted", { name: menu.name }));
    leavePage("menus");
  }

  static styles = [
    shared,
    listStyles,
    stateStyles,
    numberStyles,
    css`
      .pick {
        margin-bottom: 12px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .group {
        margin: 20px 4px 8px;
      }
      h2 {
        overflow-wrap: anywhere;
      }
      p {
        margin: 0 0 12px;
      }
      .notes {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      summary {
        min-height: 32px;
        line-height: 32px;
        font-weight: 500;
        cursor: pointer;
      }
      .numbers {
        margin: 12px 0;
        padding-top: 12px;
        border-top: 1px solid var(--divider-color);
      }
    `,
  ];
}
define("swizzle-menu-view", MenuView);
