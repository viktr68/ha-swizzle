// An evening's page (SPEC §7c): what was made, what everybody thought of it, and photos.

import { LitElement, css, html, nothing } from "lit";
import { api, type Evening } from "./api";
import type { App } from "./app";
import { define } from "./define";
import "./delete-button";
import { listStyles } from "./drink-parts";
import { openGuestPage } from "./guest-view";
import { t } from "./i18n/index.ts";
import { eveningBar, eveningMenu, eveningName, eveningTime, isOn, onMenu, poursOf, type OnMenu } from "./menus";
import { ALL } from "./model";
import { follow, leavePage, toPath } from "./nav";
import "./photos";
import { pourRow, pourStyles } from "./pour-parts";
import { starsOf } from "./stars";
import { shared } from "./styles";

class EveningView extends LitElement {
  static properties = { app: { attribute: false }, eveningId: { attribute: false } };
  app!: App;
  eveningId = "";

  render() {
    const { data, log, canEdit } = this.app;
    const evening = data.evenings.find((one) => one.id === this.eveningId);
    if (!evening) return html`<div class="card"><p class="muted">${t("evening.gone")}</p></div>`;
    const on = isOn(evening);
    const menu = eveningMenu(evening, data);
    const pours = poursOf(evening, log.pours);
    const rated = log.rated(pours);
    const serves = evening.serves.flatMap((entry) => onMenu(this.app, entry, ALL) ?? []);
    const to = menu ? toPath("menus", "menu", menu.id) : "";
    const edit = toPath("menus", "evening-edit", evening.id);
    return html`
      <div class="card">
        <h2>${eveningName(evening)}</h2>
        <p class="muted">${[eveningTime(evening), data.bars.length > 1 ? eveningBar(evening, data) : ""].filter(Boolean).join(" · ")}</p>
        ${menu ? html`<p><a href=${to} @click=${(ev: MouseEvent) => follow(ev, to)}>${menu.name}</a></p>` : evening.gone?.menu ? html`<p class="muted">${evening.gone.menu}</p>` : nothing}
        ${serves.length ? html`<p>${t("plan.alsoServed")}: ${serves.map((one, i) => html`${i ? ", " : ""}${this.link(one)}`)}</p>` : nothing}
        ${evening.notes ? html`<p class="notes">${evening.notes}</p>` : nothing}
        ${canEdit
          ? html`<div class="actions">
              ${on ? html`<button class="primary" @click=${() => openGuestPage({ bar_id: evening.bar_id ?? undefined, menu_id: evening.menu_id ?? undefined })}><ha-icon icon="mdi:qrcode"></ha-icon>${t("evening.guestPage")}</button>` : nothing}
              <a class="button" href=${edit} @click=${(ev: MouseEvent) => follow(ev, edit)}><ha-icon icon="mdi:pencil"></ha-icon>${t("menus.edit")}</a>
              ${on ? html`<swizzle-delete-button text=${t("evening.end")} sure=${t("evening.endSure")} yes=${t("evening.end")} @confirmed=${() => this.end(evening)}></swizzle-delete-button>` : nothing}
            </div>`
          : nothing}
      </div>
      <div class="card list">
        <div class="sofar">
          <h3>${t("evening.made")}</h3>
          ${pours.length ? html`<p class="muted">${t("evening.count", { count: pours.length })}</p>` : html`<p class="muted">${t("evening.madeNone")}</p>`}
          ${rated ? html`<p class="rated">${starsOf(rated.stars, 20)} <span class="muted">${t("log.ratings", { count: rated.count })}</span></p>` : nothing}
        </div>
        ${pours.map((pour) => pourRow(this.app, pour))}
      </div>
      ${canEdit || evening.photo_ids.length
        ? html`<div class="card"><h3>${t("evening.photos")}</h3><swizzle-photos .app=${this.app} .of=${"evening"} .idOf=${evening.id} .ids=${evening.photo_ids} .can=${canEdit}></swizzle-photos></div>`
        : nothing}
      ${canEdit
        ? html`<div class="card">
            <p class="muted">${t("evening.deleteHint")}</p>
            <swizzle-delete-button text=${t("evening.delete")} @confirmed=${() => this.deleteEvening(evening)}></swizzle-delete-button>
          </div>`
        : nothing}
    `;
  }

  private link(one: OnMenu) {
    const path = one.drink ? toPath("drinks", "drink", one.drink.id) : one.item ? toPath("bar", "item", one.item.id) : "";
    return path ? html`<a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${one.name}</a>` : one.name;
  }

  private async end(evening: Evening) {
    const { hass, run, say } = this.app;
    if (await run(api.endEvening(hass, evening.id))) say(t("evening.ended", { name: eveningName(evening) }));
  }

  private async deleteEvening(evening: Evening) {
    const { hass, run, say } = this.app;
    if ((await run(api.deleteEvening(hass, evening.id))) === undefined) return;
    say(t("evening.deleted", { name: eveningName(evening) }));
    leavePage("menus");
  }

  static styles = [
    shared,
    listStyles,
    pourStyles,
    css`
      h2,
      .notes {
        overflow-wrap: anywhere;
      }
      h3 {
        margin: 0 0 8px;
        font-size: 17px;
        font-weight: 500;
      }
      p {
        margin: 0 0 8px;
      }
      a:not(.button):not(.row) {
        color: var(--primary-color);
      }
      .notes {
        white-space: pre-wrap;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .card > .actions {
        margin-top: 12px;
      }
    `,
  ];
}
define("swizzle-evening-view", EveningView);
