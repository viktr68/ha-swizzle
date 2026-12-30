// A menu's page (SPEC §7): what is on it at the bar looked at, and what it takes for a number of guests.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { api, type Menu, type Need } from "./api";
import type { App } from "./app";
import { define } from "./define";
import "./delete-button";
import { rememberBar, rememberedBar } from "./device.ts";
import { listStyles, stateLine, stateStyles } from "./drink-parts";
import { startEvening } from "./evening-form";
import { openGuestPage } from "./guest-view";
import { t } from "./i18n/index.ts";
import { groupName, HAVE, haveOf, menuGroups, needText, toBuy, type OnMenu } from "./menus";
import { ALL, itemName } from "./model";
import { follow, leavePage, toPath } from "./nav";
import { picture } from "./photo";
import { addToList, hasList } from "./shopping-list";
import { shared } from "./styles";

/** How many guests it was last worked out for. Kept while the panel is open. */
let lastGuests = 6;

class MenuView extends LitElement {
  static properties = {
    app: { attribute: false },
    menuId: { attribute: false },
    _choice: { state: true },
    _guests: { state: true },
    _own: { state: true },
    _open: { state: true },
    _needs: { state: true },
  };
  app!: App;
  menuId = "";
  _choice = rememberedBar();
  _guests = lastGuests;
  /** Those of which there are to be more or fewer than one for each guest, by version. */
  _own: Record<string, number> = {};
  /** The part for guests is unfolded. */
  _open = false;
  _needs?: Need[];
  private asked = "";

  private get menu(): Menu | undefined {
    return this.app.data.menus.find((one) => one.id === this.menuId);
  }

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("menuId")) this._own = {};
  }

  protected updated(changed: PropertyValues) {
    if (this._open) void this.plan(changed.has("app"));
  }

  render() {
    const { menu, app } = this;
    if (!menu) return html`<div class="card"><p class="muted">${t("menus.gone")}</p></div>`;
    const { canEdit, ready } = app;
    const choice = ready.pick(this._choice);
    const groups = menuGroups(app, menu, choice);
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
    this._choice = choice;
    rememberBar(choice);
  }

  /** One bar: a guest page and an evening are always at one. */
  private bar(choice: string): string {
    return choice === ALL ? this.app.ready.used[0].id : choice;
  }

  private thing(one: OnMenu, choice: string) {
    const path = one.drink ? toPath("drinks", "drink", one.drink.id) : one.item ? toPath("bar", "item", one.item.id) : "";
    const { catalog } = this.app;
    const about = one.version ? one.version.lines.map((line) => catalog.inline(line.ingredient_id)).join(", ") : [one.item?.label ? catalog.name(one.item.ingredient_id) : "", one.item?.producer].filter(Boolean).join(" · ");
    const state = one.found
      ? stateLine(this.app, one.found, choice)
      : one.can
        ? html`<span class="state ready"><ha-icon icon=${one.fetch ? "mdi:walk" : "mdi:check-circle"}></ha-icon><span>${one.fetch ? t("menus.fetch", { bar: one.fetch.name }) : t("menus.there")}</span></span>`
        : html`<span class="state short"><ha-icon icon="mdi:cart-outline"></ha-icon><span>${t("menus.out")}</span></span>`;
    const inside = html`${picture(this.app.hass, one.photo, one.glass, 56)}
      <span class="what">
        <span>${one.name}</span>
        ${about ? html`<span class="muted">${about}</span>` : nothing}
        ${state}
        ${one.off ? html`<span class="state"><ha-icon icon="mdi:eye-off-outline"></ha-icon><span>${t("menus.offNow")}</span></span>` : nothing}
      </span>`;
    return path ? html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${inside}</a>` : html`<div class="row">${inside}</div>`;
  }

  // --- For guests ---------------------------------------------------------------

  private wanted(drinks: OnMenu[]): { version_id: string; servings: number }[] {
    return drinks.map(({ version }) => ({ version_id: version!.id, servings: this._own[version!.id] ?? this._guests })).filter((one) => one.servings > 0);
  }

  /** Asks the server, once for each question. `again`: something in the bar may have changed. */
  private async plan(again: boolean) {
    const menu = this.menu;
    if (!menu) return;
    const { hass, ready, run } = this.app;
    const choice = ready.pick(this._choice);
    const drinks = menuGroups(this.app, menu, choice).find((one) => one.group === "drink")?.things ?? [];
    const question = JSON.stringify([this.bar(choice), this.wanted(drinks)]);
    if (question === this.asked && !again) return;
    this.asked = question;
    const wanted = this.wanted(drinks);
    if (!wanted.length) {
      this._needs = [];
      return;
    }
    let needs: Need[] | undefined;
    try {
      needs = await api.planMenu(hass, this.bar(choice), wanted);
    } catch (err) {
      await run(Promise.reject(err));
    }
    if (needs && question === this.asked) this._needs = needs;
  }

  private forGuests(drinks: OnMenu[], choice: string) {
    const number = (label: string, value: number, set: (n: number) => void, shown: unknown, min = 0) => html`<label class="number">
      <span>${shown}</span>
      <input type="number" inputmode="numeric" min=${min} max="200" aria-label=${label} .value=${String(value)}
        @change=${(ev: Event) => {
          const input = ev.target as HTMLInputElement;
          const n = Math.min(200, Math.max(min, Math.round(Number(input.value)) || min));
          input.value = String(n);
          set(n);
        }} />
    </label>`;
    const { used } = this.app.ready;
    return html`<details class="card" ?open=${this._open} @toggle=${(ev: Event) => (this._open = (ev.target as HTMLDetailsElement).open)}>
      <summary>${t("menus.forGuests")}</summary>
      <p class="muted">${t("menus.forGuestsHint")}</p>
      ${number(t("menus.guests"), this._guests, (n) => ((this._guests = lastGuests = n), (this._own = {})), t("menus.guests"), 1)}
      ${choice === ALL && used.length > 1
        ? html`<label>${t("menus.atBar")}
            <select @change=${(ev: Event) => this.pick((ev.target as HTMLSelectElement).value)}>${used.map((bar) => html`<option value=${bar.id}>${bar.name}</option>`)}</select>
          </label>`
        : nothing}
      <div class="numbers">
        ${drinks.map((one) => number(t("menus.howMany", { name: one.name }), this._own[one.key] ?? this._guests, (n) => (this._own = { ...this._own, [one.key]: n }), one.name))}
      </div>
      <h3>${t("menus.takes")}</h3>
      <div role="status">${this._needs ? this.needs(this._needs) : html`<p class="muted">${t("common.loading")}</p>`}</div>
    </details>`;
  }

  private needs(needs: Need[]) {
    if (!needs.length) return html`<p class="muted">${t("menus.nothing")}</p>`;
    const { catalog, data, ready } = this.app;
    const buy = toBuy(needs);
    return html`
      ${[...HAVE].reverse().map((have) => {
        const some = needs.filter((need) => haveOf(need.state) === have);
        if (!some.length) return nothing;
        return html`<h4 class=${have}>${t(`menus.have_${have}`)}</h4>
          <ul class="needs">
            ${some.map((need) => {
              const item = data.items.find((one) => one.id === need.item_id);
              const how = need.state ? ready.line(need.state, need.ingredient_id) : "";
              return html`<li>
                <span class="amount">${needText(need, data)}</span>
                <span class="thing"
                  >${item ? itemName(item, catalog) : catalog.name(need.ingredient_id)}
                  ${need.optional || (how && have !== "buy") || (need.state?.how === "missing" && need.state.buy !== need.ingredient_id)
                    ? html`<span class="muted">${[need.optional ? t("menus.optional") : "", how].filter(Boolean).join(" · ")}</span>`
                    : nothing}</span
                >
              </li>`;
            })}
          </ul>`;
      })}
      ${buy.length && hasList(this.app) ? html`<button @click=${() => addToList(this.app, { ingredient_ids: buy })}><ha-icon icon="mdi:cart-plus"></ha-icon>${t("menus.buyAll")}</button>` : nothing}
    `;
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
      .number {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 8px;
        color: var(--primary-text-color);
        font-size: 15px;
      }
      .number span {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .number input:not([type="checkbox"]) {
        flex: none;
        width: 84px;
        margin: 0;
      }
      .numbers {
        margin: 12px 0;
        padding-top: 12px;
        border-top: 1px solid var(--divider-color);
      }
      h3 {
        margin: 16px 0 4px;
        font-size: 17px;
        font-weight: 500;
      }
      h4 {
        margin: 12px 0 0;
        font-size: 14px;
        font-weight: 500;
        color: var(--secondary-text-color);
      }
      h4.buy,
      h4.little {
        color: var(--error-color, #db4437);
      }
      .needs {
        list-style: none;
        margin: 4px 0 12px;
        padding: 0;
      }
      .needs li {
        display: flex;
        gap: 12px;
        padding: 4px 0;
      }
      .needs .amount {
        flex: 0 0 110px;
        font-weight: 500;
      }
      .needs .thing {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .needs .muted {
        display: block;
      }
    `,
  ];
}
define("swizzle-menu-view", MenuView);
