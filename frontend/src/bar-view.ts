// The Bar tab (SPEC §6, §7): what is in a bar, with have / low / out on every row, and nothing else to
// open for a quick sweep.

import { LitElement, html, css, nothing } from "lit";
import { api, STATUSES, type Bar, type Item, type Status } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { language, t, type Key } from "./i18n/index.ts";
import { ALL, groupItems, inUse, isPast, itemName, pickBar, sectionsFor, type Section } from "./model";
import { isModified, openPage, toPath } from "./nav";
import { shared } from "./styles";

const BAR_KEY = "swizzle-bar";
const GROUP_KEY = "swizzle-bar-group";

/** Remembered on this device. Without storage (a private window) it is forgotten, and nothing breaks. */
export const remembered = (): string | null => {
  try {
    return localStorage.getItem(BAR_KEY);
  } catch {
    return null;
  }
};
const remember = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* not remembered */
  }
};
const rememberedGroup = (): "kind" | "place" => {
  try {
    return localStorage.getItem(GROUP_KEY) === "place" ? "place" : "kind";
  } catch {
    return "kind";
  }
};

export const showDate = (day: string): string =>
  new Date(`${day}T12:00:00`).toLocaleDateString(language(), { day: "numeric", month: "short", year: "numeric" });

class BarView extends LitElement {
  static properties = { app: { attribute: false }, _choice: { state: true }, _by: { state: true } };
  app!: App;
  _choice = remembered();
  _by = rememberedGroup();

  private pick(choice: string) {
    this._choice = choice;
    remember(BAR_KEY, choice);
  }

  private group(by: "kind" | "place") {
    this._by = by;
    remember(GROUP_KEY, by);
  }

  render() {
    const { data, canEdit } = this.app;
    const choice = pickBar(data, this._choice);
    const used = inUse(data);
    const away = data.bars.filter((bar) => bar.away);
    const bar = data.bars.find((one) => one.id === choice);
    const sections = sectionsFor(data, choice);
    const empty = !sections.some((section) => section.items.length);
    return html`
      ${used.length > 1 || bar?.away
        ? html`<div class="choices pick" role="group" aria-label=${t("bar.which")}>
            ${used.map((one) => this.choice(one.id, choice, html`<ha-icon .icon=${one.icon}></ha-icon>${one.name}`))}
            ${bar?.away ? this.choice(bar.id, choice, html`<ha-icon .icon=${bar.icon}></ha-icon>${bar.name}`) : nothing}
            ${used.length > 1 ? this.choice(ALL, choice, t("bar.all")) : nothing}
          </div>`
        : nothing}
      ${bar?.away
        ? html`<div class="card note">
            <p>${t("bar.awayNote")}</p>
            ${canEdit ? html`<button class="primary" @click=${() => this.bringBack(bar)}>${t("bar.bringBack")}</button>` : nothing}
          </div>`
        : nothing}
      ${empty && !bar?.away
        ? this.empty()
        : html`<div class="tools">
              <div class="choices" role="group" aria-label=${t("bar.groupBy")}>
                ${(["kind", "place"] as const).map(
                  (by) => html`<button aria-pressed=${this._by === by} @click=${() => this.group(by)}>${t(by === "kind" ? "bar.byKind" : "bar.byPlace")}</button>`,
                )}
              </div>
              ${canEdit ? this.addLink(t("bar.add")) : nothing}
            </div>
            ${sections.map((section) => this.section(section))}`}
      ${away.length && !bar?.away
        ? html`<h2 class="away">${t("bar.awayTitle")}</h2>
            <div class="card list">
              ${away.map(
                (one) => html`<button class="plain" @click=${() => this.pick(one.id)}>
                  <ha-icon .icon=${one.icon}></ha-icon><span>${one.name}</span>
                  <span class="muted">${t("bar.items", { count: data.items.filter((item) => item.bar_id === one.id).length })}</span>
                </button>`,
              )}
            </div>`
        : nothing}
    `;
  }

  private choice(id: string, chosen: string, content: unknown) {
    return html`<button aria-pressed=${id === chosen} @click=${() => this.pick(id)}>${content}</button>`;
  }

  private addLink(text: string) {
    const path = toPath("bar", "add");
    return html`<a class="button primary" href=${path} @click=${(ev: MouseEvent) => this.follow(ev, path)}><ha-icon icon="mdi:plus"></ha-icon>${text}</a>`;
  }

  private follow(ev: MouseEvent, path: string) {
    if (isModified(ev)) return;
    ev.preventDefault();
    openPage(path);
  }

  private empty() {
    return html`<div class="card empty">
      <h2>${t("bar.emptyTitle")}</h2>
      ${this.app.canEdit
        ? html`<p class="muted">${t("bar.emptyText")}</p>
            ${this.addLink(t("bar.emptyAdd"))}`
        : nothing}
    </div>`;
  }

  private section({ bar, items }: Section) {
    const { data, catalog } = this.app;
    const groups = groupItems(items, this._by, data, catalog);
    const title = (key: string) =>
      this._by === "kind" ? t(`kind.${key}` as Key) : (data.settings.locations.find((place) => place.id === key)?.name ?? t("bar.noPlace"));
    return html`
      ${bar === undefined ? nothing : html`<h2>${bar ? bar.name : t("common.shared")}</h2>`}
      ${groups.map(
        (group) => html`<section class="card list">
          <h3>${title(group.key)}</h3>
          ${group.items.map((item) => this.row(item))}
        </section>`,
      )}
    `;
  }

  private row(item: Item) {
    const { catalog, canEdit } = this.app;
    const name = itemName(item, catalog);
    const path = toPath("bar", "item", item.id);
    const about = [
      item.label ? catalog.name(item.ingredient_id) : "",
      item.count ? t("bar.count", { count: item.count }) : "",
      item.spares && item.status !== "out" ? t("bar.spares", { count: item.spares }) : "",
      item.opened_on && item.status !== "out" ? t("bar.opened", { date: showDate(item.opened_on) }) : "",
      item.best_before && item.status !== "out" && !isPast(item) ? t("bar.bestBefore", { date: showDate(item.best_before) }) : "",
    ].filter(Boolean);
    return html`<div class="row ${item.status}">
      <a href=${path} @click=${(ev: MouseEvent) => this.follow(ev, path)}>
        <span class="name">${name}</span>
        ${about.length ? html`<span class="muted">${about.join(" · ")}</span>` : nothing}
        ${isPast(item) ? html`<span class="past">${t("bar.past", { date: showDate(item.best_before!) })}</span>` : nothing}
      </a>
      <div class="status" role="group" aria-label=${t("bar.statusOf", { name })}>
        ${STATUSES.map(
          (status) => html`<button class=${status} aria-pressed=${item.status === status} ?disabled=${!canEdit} @click=${() => this.setStatus(item, status)}>
            ${t(`bar.${status}`)}
          </button>`,
        )}
      </div>
      ${item.status === "out" && item.spares && canEdit
        ? html`<div class="spare">
            ${t("bar.sparesLeft", { count: item.spares })}
            <button @click=${() => this.app.run(api.openSpare(this.app.hass, item.id))}>${t("bar.openSpare")}</button>
          </div>`
        : nothing}
    </div>`;
  }

  private async setStatus(item: Item, status: Status) {
    if (item.status === status) return;
    const { hass, catalog, run, say } = this.app;
    const { status: was, count, bought_on, opened_on, best_before } = item;
    if (!(await run(api.setStatus(hass, item.id, status)))) return;
    // A slip of the thumb loses nothing: undo puts the count and the dates back too.
    say(t("bar.statusSet", { name: itemName(item, catalog), status: t(`bar.${status}`) }), () =>
      run(api.saveItem(hass, item.id, { status: was, count, bought_on, opened_on, best_before })),
    );
  }

  private async bringBack(bar: Bar) {
    if (await this.app.run(api.putAway(this.app.hass, bar.id, false))) this.app.say(t("bar.broughtBack", { name: bar.name }));
  }

  static styles = [
    shared,
    css`
      .pick {
        margin-bottom: 12px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .tools {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 12px;
      }
      h2 {
        margin: 20px 4px 8px;
      }
      h3 {
        font-size: 14px;
        font-weight: 500;
        color: var(--secondary-text-color);
        margin: 0;
        padding: 12px 16px 4px;
      }
      .list {
        padding: 0;
        overflow: hidden;
      }
      .note p {
        margin: 0 0 12px;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
        padding: 6px 12px 6px 16px;
      }
      .row + .row,
      .plain + .plain {
        border-top: 1px solid var(--divider-color);
      }
      .row a {
        flex: 1 1 120px;
        min-width: 0;
        min-height: 44px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        color: inherit;
        text-decoration: none;
        overflow-wrap: anywhere;
      }
      .row .muted {
        font-size: 13px;
      }
      .row .past {
        font-size: 13px;
        color: var(--error-color, #db4437);
      }
      .row.out .name {
        color: var(--secondary-text-color);
        text-decoration: line-through;
      }
      .status {
        display: flex;
        flex: none;
        border: 1px solid var(--divider-color);
        border-radius: 20px;
        overflow: hidden;
      }
      .status button {
        min-height: 40px;
        min-width: 48px;
        padding: 0 8px;
        border: 0;
        border-radius: 0;
        color: var(--secondary-text-color);
      }
      .status button + button {
        border-left: 1px solid var(--divider-color);
      }
      .status button:focus-visible {
        outline-offset: -3px;
      }
      .status button:disabled {
        opacity: 1;
      }
      .status button[aria-pressed="true"] {
        color: #fff;
        font-weight: 600;
      }
      .status .have[aria-pressed="true"] {
        background: #2e7d32;
      }
      .status .low[aria-pressed="true"] {
        background: #b45309;
      }
      .status .out[aria-pressed="true"] {
        background: #616161;
      }
      .spare {
        flex-basis: 100%;
        display: flex;
        align-items: center;
        gap: 8px;
        padding-bottom: 4px;
        font-size: 14px;
      }
      .spare button {
        min-height: 36px;
      }
      .plain {
        width: 100%;
        min-height: 52px;
        justify-content: flex-start;
        gap: 12px;
        border: 0;
        border-radius: 0;
        padding: 0 16px;
        color: var(--primary-text-color);
      }
      .plain span:first-of-type {
        flex: 1;
        text-align: start;
      }
      .empty {
        text-align: center;
        padding: 32px 16px;
      }
      .empty p {
        margin: 0 0 16px;
      }
    `,
  ];
}
define("swizzle-bar-view", BarView);
