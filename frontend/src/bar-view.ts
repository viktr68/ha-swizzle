// The Bar tab (SPEC §6, §7): what is in a bar, with have / low / out on every row, and nothing else to
// open for a quick sweep.

import { LitElement, html, css, nothing } from "lit";
import { api, type Bar, type Item } from "./api";
import type { App } from "./app";
import { batchCard } from "./batch-parts";
import { stateStyles } from "./drink-parts";
import { define } from "./define";
import { rememberBar, rememberedBar, rememberedGroup, rememberGroup } from "./device.ts";
import { beginText, reason, showDate } from "./freshness.ts";
import { IN_LIST } from "./glass-view";
import { t, type Key } from "./i18n/index.ts";
import { itemPic, picStyles } from "./ingredient-pic";
import { ALL, groupItems, inUse, itemName, pickBar, sectionsFor, type Section } from "./model";
import { makePath } from "./labels";
import { follow, toPath } from "./nav";
import { amountText } from "./recipes";
import { beginItem } from "./pour-parts";
import { spareOffer, statusButtons, statusStyles } from "./status-parts";
import { shared } from "./styles";
import "./temperature";
import { fromMl } from "./units";

class BarView extends LitElement {
  static properties = { app: { attribute: false }, place: { attribute: false }, _choice: { state: true }, _by: { state: true } };
  app!: App;
  /** Only what stands in one place, at any bar in use: what the label on a shelf opens (SPEC §7c). By id. */
  place = "";
  _choice = rememberedBar();
  _by = rememberedGroup();

  private pick(choice: string) {
    this._choice = choice;
    rememberBar(choice);
  }

  private group(by: "kind" | "place") {
    this._by = by;
    rememberGroup(by);
  }

  render() {
    if (this.place) return this.onPlace();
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
              <div class="actions">${this.ingredients()}${canEdit ? this.addLink(t("bar.add")) : nothing}</div>
            </div>
            ${sections.map((section) => this.section(section))}`}
      ${batchCard(this.app, data.batches.filter((one) => choice === ALL ? !data.bars.find((other) => other.id === one.bar_id)?.away : [choice, null].includes(one.bar_id)), choice)}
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

  private onPlace() {
    const { data } = this.app;
    const place = data.settings.locations.find((one) => one.id === this.place);
    if (!place) return html`<div class="card"><p class="muted">${t("bar.placeGone")}</p></div>`;
    const sections = sectionsFor(data, ALL).map((one) => ({ ...one, items: one.items.filter((item) => item.location === place.id) })).filter((one) => one.items.length);
    const path = makePath({ kind: "place", id: place.id });
    const batches = data.batches.filter((one) => one.left && one.location === place.id && !data.bars.find((bar) => bar.id === one.bar_id)?.away);
    return html`
      <h1>${place.name} <swizzle-temperature .app=${this.app} .place=${place.id}></swizzle-temperature></h1>
      ${sections.map((one) => this.section(inUse(data).length > 1 ? one : { items: one.items }, "kind"))}
      ${batchCard(this.app, batches, ALL)}
      ${sections.length || batches.length ? nothing : html`<div class="card"><p class="muted">${t("bar.placeEmpty")}</p></div>`}
      <a class="button" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}><ha-icon icon="mdi:qrcode"></ha-icon>${t("labels.make")}</a>
    `;
  }

  private choice(id: string, chosen: string, content: unknown) {
    return html`<button aria-pressed=${id === chosen} @click=${() => this.pick(id)}>${content}</button>`;
  }

  private addLink(text: string) {
    const path = toPath("bar", "add");
    return html`<a class="button primary" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}><ha-icon icon="mdi:plus"></ha-icon>${text}</a>`;
  }

  private ingredients() {
    const path = toPath("bar", "ingredients");
    return html`<a class="button" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${t("ingredients.title")}</a>`;
  }

  private empty() {
    return html`<div class="card empty">
      <h2>${t("bar.emptyTitle")}</h2>
      ${this.app.canEdit
        ? html`<p class="muted">${t("bar.emptyText")}</p>
            <div class="actions">${this.addLink(t("bar.emptyAdd"))}${this.ingredients()}</div>`
        : this.ingredients()}
    </div>`;
  }

  private section({ bar, items }: Section, by = this._by) {
    const { data, catalog } = this.app;
    const groups = groupItems(items, by, data, catalog);
    const title = (key: string) =>
      by === "kind" ? t(`kind.${key}` as Key) : (data.settings.locations.find((place) => place.id === key)?.name ?? t("bar.noPlace"));
    return html`
      ${bar === undefined ? nothing : html`<h2>${bar ? bar.name : t("common.shared")}</h2>`}
      ${groups.map(
        (group) => html`<section class="card list">
          <h3>${title(group.key)}${by === "place" && group.key ? html` <swizzle-temperature .app=${this.app} .place=${group.key}></swizzle-temperature>` : nothing}</h3>
          ${group.items.map((item) => this.row(item))}
        </section>`,
      )}
    `;
  }

  private row(item: Item) {
    const { catalog, canEdit, data, hass } = this.app;
    const name = itemName(item, catalog);
    const fresh = data.fresh[item.id];
    const why = fresh?.state ? fresh.why : null;
    const begin = canEdit ? beginText(item, fresh, catalog) : undefined;
    const path = toPath("bar", "item", item.id);
    const about = [
      item.label ? catalog.name(item.ingredient_id) : "",
      item.unmixed ? t("item.isUnmixed") : "",
      item.count ? t("bar.count", { count: item.count }) : "",
      item.remaining_ml && item.status !== "out" ? t("bar.left", { amount: this.amount(item.remaining_ml) }) : "",
      item.spares && item.status !== "out" ? t("bar.spares", { count: item.spares }) : "",
      item.opened_on && why !== "opened" && item.status !== "out" ? t("bar.opened", { date: showDate(item.opened_on) }) : "",
      item.best_before && why !== "best_before" && item.status !== "out" ? t("bar.bestBefore", { date: showDate(item.best_before) }) : "",
    ].filter(Boolean);
    return html`<div class="row ${item.status}">
      <a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
        ${itemPic(hass, catalog, item, IN_LIST)}
        <span class="what">
          <span class="name">${name}</span>
          ${about.length ? html`<span class="muted">${about.join(" · ")}</span>` : nothing}
          ${item.serve && item.status !== "out" && item.location ? html`<swizzle-item-temperature .app=${this.app} .place=${item.location} .item=${item}></swizzle-item-temperature>` : nothing}
          ${why ? html`<span class=${fresh.state!}>${t(fresh.state === "past" ? "fresh.past" : "fresh.close", { reason: reason(item, fresh, catalog) })}</span>` : nothing}
        </span>
      </a>
      ${statusButtons(this.app, item)}
      ${begin ? html`<div class="spare"><button aria-label=${`${begin}: ${name}`} @click=${() => beginItem(this.app, item, begin)}>${begin}</button></div>` : nothing}
      ${spareOffer(this.app, item)}
    </div>`;
  }

  private amount(ml: number): string {
    const unit = this.app.data.settings.units;
    return amountText({ amount: fromMl(ml, unit), unit });
  }

  private async bringBack(bar: Bar) {
    if (await this.app.run(api.putAway(this.app.hass, bar.id, false))) this.app.say(t("bar.broughtBack", { name: bar.name }));
  }

  static styles = [
    shared,
    statusStyles,
    picStyles,
    stateStyles,
    css`
      a.row {
        flex-wrap: nowrap;
        gap: 12px;
        color: inherit;
        text-decoration: none;
      }
      a.row:focus-visible {
        outline-offset: -2px;
      }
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
      h1 {
        margin: 4px 4px 12px;
        font-size: 24px;
        font-weight: 500;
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
        padding: 6px 12px;
      }
      .row + .row,
      .plain + .plain {
        border-top: 1px solid var(--divider-color);
      }
      .row a {
        flex: 1 1 136px;
        min-width: 0;
        min-height: 44px;
        display: flex;
        align-items: center;
        gap: 10px;
        color: inherit;
        text-decoration: none;
      }
      .row .what {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        overflow-wrap: anywhere;
      }
      .row .muted {
        font-size: 13px;
      }
      .row .past,
      .row .close {
        font-size: 13px;
      }
      .row .past {
        color: var(--error-color, #db4437);
      }
      .row.out .name {
        color: var(--secondary-text-color);
        text-decoration: line-through;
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
      .empty .actions {
        justify-content: center;
      }
      .empty p {
        margin: 0 0 16px;
      }
    `,
  ];
}
define("swizzle-bar-view", BarView);
