// The Menus tab (SPEC §7): the menus, and the evenings with guests.

import { LitElement, css, html, nothing } from "lit";
import type { Menu } from "./api";
import type { App } from "./app";
import { blindRow, blindsOf } from "./blind-parts";
import { define } from "./define";
import { listStyles } from "./drink-parts";
import { eveningRow, planRow } from "./evening-parts";
import { openGuestPage } from "./guest-view";
import { t } from "./i18n/index.ts";
import { forgetPicked, menuBar, menuChoice } from "./menu-bar.ts";
import { eveningsOf, menuGroups } from "./menus";
import { follow, toPath } from "./nav";
import { plansOf } from "./plans.ts";
import { shared } from "./styles";

const PAGE = 20;

class MenusView extends LitElement {
  static properties = { app: { attribute: false }, _show: { state: true } };
  app!: App;
  _show = PAGE;

  connectedCallback() {
    super.connectedCallback();
    forgetPicked();
  }

  render() {
    const { canEdit, data } = this.app;
    const menus = [...data.menus].sort((a, b) => a.name.localeCompare(b.name));
    const evenings = eveningsOf(data);
    const tests = blindsOf(data);
    const plans = plansOf(data);
    const prepare = toPath("menus", "plan-edit", "new");
    const go = (icon: string, text: string, ...page: string[]) => {
      const path = toPath("menus", ...page);
      return html`<a class="button" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}><ha-icon .icon=${icon}></ha-icon>${text}</a>`;
    };
    return html`
      ${canEdit ? html`<div class="tools">
            <a class="button primary" href=${prepare} @click=${(ev: MouseEvent) => follow(ev, prepare)}><ha-icon icon="mdi:clipboard-check-outline"></ha-icon>${t("plan.prepare")}</a>
            <button @click=${() => openGuestPage()}><ha-icon icon="mdi:qrcode"></ha-icon>${t("guestHost.title")}</button></div>` : nothing}
      ${plans.length ? html`<h2>${t("plan.title")}</h2><div class="card list">${plans.map((one) => planRow(this.app, one))}</div>` : nothing}
      <h2>${t("menus.title")}</h2>
      ${menus.length ? html`<div class="card list">${menus.map((menu) => this.menu(menu))}</div>` : html`<div class="card"><p class="muted">${t("menus.none")}</p></div>`}
      ${canEdit ? html`<div class="tools">${go("mdi:plus", t("menus.add"), "edit", "new")}</div>` : nothing}
      <h2>${t("evening.title")}</h2>
      ${evenings.length ? html`<div class="card list">${evenings.slice(0, this._show).map((one) => eveningRow(this.app, one))}</div>` : html`<div class="card"><p class="muted">${t("evening.none")}</p></div>`}
      ${evenings.length > this._show ? html`<div class="tools"><button @click=${() => (this._show += PAGE)}>${t("log.more")}</button></div>` : nothing}
      ${canEdit ? html`<div class="tools">${go("mdi:play", t("evening.start"), "evening-edit", "start")}${go("mdi:plus", t("evening.past"), "evening-edit", "new")}</div>` : nothing}
      <h2>${t("blind.title")}</h2>
      ${tests.length ? html`<div class="card list">${tests.map((one) => blindRow(this.app, one))}</div>` : html`<div class="card"><p class="muted">${t("blind.none")}</p></div>`}
      ${canEdit ? html`<div class="tools">${go("mdi:plus", t("blind.start"), "blind", "new")}</div>` : nothing}
    `;
  }

  private menu(menu: Menu) {
    const path = toPath("menus", "menu", menu.id);
    const { ready } = this.app;
    const things = menuGroups(this.app, menu, menuChoice(menu, ready)).flatMap((group) => group.things);
    const own = ready.used.length > 1 && menuBar(menu, ready.used);
    const bar = own ? `${ready.used.find((one) => one.id === own)!.name} · ` : "";
    const about = things.length ? t("menus.makeable", { n: things.filter((one) => one.can).length, all: things.length }) : t("menus.empty");
    return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
      <span class="what"><span>${menu.name}</span><span class="muted">${bar}${about}</span></span>
    </a>`;
  }

  static styles = [
    shared,
    listStyles,
    css`
      h2 {
        margin: 20px 4px 8px;
      }
      p {
        margin: 0;
      }
      .tools {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 12px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .row {
        padding-inline-start: 16px;
      }
    `,
  ];
}
define("swizzle-menus-view", MenusView);
