// The Tonight tab (SPEC §7): what can be made at the bar you stand at, what is one short, and what is
// served as it is.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import type { Order } from "./api";
import type { App } from "./app";
import { batchRow, inOrder } from "./batch-parts";
import "./buy-next";
import { blindRow, toScore } from "./blind-parts";
import { isGone } from "./collections.ts";
import { define } from "./define";
import { rememberBar, rememberClosed, rememberedBar, rememberedClosed } from "./device.ts";
import { drinkRow, filterFields, listStyles, NO_FILTERS, stateStyles, type Filters } from "./drink-parts";
import { eveningRow, planRow } from "./evening-parts";
import { openGuestPage } from "./guest-view";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { likeFilter } from "./like";
import { eveningsOf, isOn } from "./menus";
import { ALL } from "./model";
import { follow, replacePage, toPath } from "./nav";
import { isToday, plansOf } from "./plans.ts";
import { orderCard, orderStyles } from "./order-parts";
import { picture } from "./photo";
import { logServed, usualServing } from "./pour-parts";
import type { OnOffer } from "./readiness";
import type { Drink, Version } from "./recipes";
import { shared } from "./styles";
import "./temperature";
import { dismissFirst, firstRow, firstStyles } from "./use-first";

/** Kept while a drink is open, so back returns to the same list. */
const last: Filters = { ...NO_FILTERS };

/** Every version is there by itself (SPEC §7). */
type One = { drink: Drink; version: Version };

class TonightView extends LitElement {
  static properties = { app: { attribute: false }, at: { attribute: false }, orders: { attribute: false }, _choice: { state: true }, _filters: { state: true }, _closed: { state: true }, _surprise: { state: true } };
  app!: App;
  /** The bar whose label was scanned, by id (SPEC §7c). */
  at = "";
  /** What guests asked for, the oldest first. */
  orders: Order[] = [];
  _choice = rememberedBar();
  _filters = { ...last };
  _closed = rememberedClosed();
  /** What was picked by "Surprise me": a version's id. */
  _surprise = "";

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("at") && this.scanned && !this.scanned.away) this.pick(this.at);
    if (isGone(this._filters.collection, this.app.data)) this.filter({ collection: "" });
  }
  /** Shown as if it was picked here, and from then on Tonight is Tonight. */
  protected updated() {
    if (this.scanned && !this.scanned.away) replacePage(toPath("tonight"));
  }
  private get scanned() {
    return this.at ? this.app.data.bars.find((bar) => bar.id === this.at) : undefined;
  }

  private pick(choice: string) {
    this._choice = choice;
    this._surprise = "";
    rememberBar(choice);
  }

  private filter(change: Partial<Filters>) {
    this._filters = { ...Object.assign(last, change) };
  }

  private toggle(group: string, open: boolean) {
    if (open !== this._closed.has(group)) return;
    const closed = new Set(this._closed);
    if (open) closed.delete(group);
    else closed.add(group);
    this._closed = closed;
    rememberClosed(closed);
  }

  /** A drink first and then one of its versions: many versions don't make it come up more often. */
  private surprise(from: One[]) {
    const any = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
    const others = from.length > 1 ? from.filter((one) => one.version.id !== this._surprise) : from;
    const drink = any([...new Set(others.map((one) => one.drink))]);
    this._surprise = any(others.filter((one) => one.drink === drink)).version.id;
  }

  render() {
    const { book, data, ready } = this.app;
    const choice = ready.pick(this._choice);
    const filtered = Object.values(this._filters).some(Boolean);
    const like = likeFilter(this._filters.like, book);
    const found = book.each(this._filters).filter(({ drink }) => !like || like.has(drink.id));
    if (like) found.sort((a, b) => like.get(b.drink.id)! - like.get(a.drink.id)!);
    const ids = new Set(found.map(({ version }) => version.id));
    // For a batch whose version is deleted. That was nobody's favourite.
    const drinks = new Set(this._filters.favourite ? [] : found.map(({ drink }) => drink.id));
    // What is in a bottle already comes before that, when what is added is there too (SPEC §7d).
    const batches = inOrder(data.batches).filter((one) => ["ready", "swap"].includes(ready.batch(one, choice)?.match.state ?? "") && (!filtered || (one.version_id ? ids.has(one.version_id) : drinks.has(one.drink_id ?? ""))));
    const mixed = new Set(batches.map((one) => one.version_id));
    // What is wanted comes first.
    const inState = (state: string) => {
      const some = found.filter((one) => !mixed.has(one.version.id) && ready.version(one.version.id, choice).match.state === state);
      return [...some.filter(({ drink }) => ready.want(drink.id)), ...some.filter(({ drink }) => !ready.want(drink.id))];
    };
    const [now, swap, fetch] = [inState("ready"), inState("swap"), inState("fetch")];
    const makeable = [...now, ...swap];
    const first = filtered ? [] : ready.first(choice);
    const surprise = makeable.find((one) => one.version.id === this._surprise);
    const row = ({ drink, version }: One, quiet = false) => drinkRow(this.app, drink, choice, { only: version, quiet });
    const wanted = data.wants.filter((want) => !want.done_on).length;
    const want = toPath("drinks", "want");
    // The filters are about drinks; without alcohol, a soda fits too.
    const served = ready.served(choice).filter(({ group }) => !filtered || (group === "soft" && this._filters.family === "non_alcoholic" && !this._filters.spirit && !this._filters.favourite && !this._filters.unmade && !this._filters.collection && !like && this._filters.strong !== "strong"));
    const tests = toScore(data);
    const evenings = eveningsOf(data).filter((one) => isOn(one) && (choice === ALL || one.bar_id === choice));
    const plans = plansOf(data).filter((one) => isToday(one) && (choice === ALL || one.bar_id === choice));
    const empty = !data.items.some((item) => !data.bars.find((bar) => bar.id === item.bar_id)?.away);
    return html`
      ${this.at && (!this.scanned || this.scanned.away) ? html`<div class="card"><p>${this.scanned ? t("tonight.barAway", { name: this.scanned.name }) : t("tonight.barGone")}</p></div>` : nothing}
      ${orderCard(this.app, this.orders)}
      ${ready.used.length > 1
        ? html`<div class="choices pick" role="group" aria-label=${t("tonight.which")}>
            ${ready.used.map((bar) => html`<button aria-pressed=${bar.id === choice} @click=${() => this.pick(bar.id)}><ha-icon .icon=${bar.icon}></ha-icon>${bar.name}</button>`)}
            <button aria-pressed=${choice === ALL} @click=${() => this.pick(ALL)}>${t("tonight.all")}</button>
          </div>`
        : nothing}
      ${tests.length ? html`<div class="card list">${tests.map((one) => blindRow(this.app, one))}</div>` : nothing}
      ${plans.length ? html`<div class="card list">${plans.map((one) => planRow(this.app, one))}</div>` : nothing}
      ${evenings.length ? html`<div class="card list">${evenings.map((one) => eveningRow(this.app, one))}</div>` : nothing}
      ${first.length
        ? html`<h2>${t("fresh.title")}</h2>
            <div class="card list first">${first.map((one) => firstRow(this.app, one, choice, this.app.canEdit ? (item) => void dismissFirst(this.app, item) : undefined))}</div>`
        : nothing}
      ${empty
        ? this.empty()
        : html`<details class="card list" ?open=${filtered}>
            <summary>${t("tonight.filter")}</summary>
            <div class="inside">${filterFields(this.app, this._filters, (change) => this.filter(change), { alike: true })}</div>
          </details>`}
      <div class="tools">
        ${makeable.length ? html`<button @click=${() => this.surprise(makeable)}><ha-icon icon="mdi:dice-multiple"></ha-icon>${t("tonight.surprise")}</button>` : nothing}
        <a class="button" href=${want} @click=${(ev: MouseEvent) => follow(ev, want)}><ha-icon icon="mdi:bookmark-outline"></ha-icon>${t("want.title")}${wanted ? ` (${wanted})` : ""}</a>
        ${this.app.canEdit && !empty ? html`<button @click=${() => openGuestPage()}><ha-icon icon="mdi:qrcode"></ha-icon>${t("guestHost.title")}</button>` : nothing}
      </div>
      <div role="status">
        ${surprise
          ? html`<div class="card list surprise">
              <h3>${t("tonight.how")}</h3>
              ${row(surprise, true)}
              ${makeable.length > 1 ? html`<button @click=${() => this.surprise(makeable)}>${t("tonight.another")}</button>` : nothing}
            </div>`
          : nothing}
      </div>

      ${empty && !makeable.length && !batches.length ? nothing : html`<h2>${t("tonight.ready")}${now.length + batches.length ? html` <span class="muted">${now.length + batches.length}</span>` : nothing}</h2>`}
      ${now.length || batches.length
        ? html`<div class="card list">${batches.map((one) => batchRow(this.app, one, choice))}${now.map((one) => row(one, true))}</div>`
        : empty
          ? nothing
          : html`<div class="card"><p class="muted">${t(filtered ? "tonight.noMatch" : "tonight.readyNone")}</p></div>`}
      ${swap.length
        ? html`<h2>${t("swap.title")} <span class="muted">${swap.length}</span></h2>
            <div class="card list">${swap.map((one) => row(one))}</div>`
        : nothing}
      ${fetch.length
        ? html`<h2>${t("tonight.fetch")} <span class="muted">${fetch.length}</span></h2>
            <div class="card list">${fetch.map((one) => row(one))}</div>`
        : nothing}
      ${ready.matches.buy_next.some((one) => one.versions.some((id) => ids.has(id)))
        ? html`<h2>${t("tonight.short")}</h2>
            <swizzle-buy-next .app=${this.app} .only=${filtered ? ids : undefined}></swizzle-buy-next>`
        : nothing}
      ${served.map(
        ({ group, items }) => html`<details class="card list" ?open=${!this._closed.has(group)} @toggle=${(ev: Event) => this.toggle(group, (ev.target as HTMLDetailsElement).open)}>
          <summary>${t(`served.${group}`)} <span class="muted">${items.length}</span></summary>
          ${items.map((item) => this.offer(item, choice))}
        </details>`,
      )}
    `;
  }

  private empty() {
    const add = toPath("bar", "add");
    return html`<div class="card empty">
      <h2>${t("tonight.emptyTitle")}</h2>
      <p class="muted">${t("tonight.emptyText")}</p>
      ${this.app.canEdit ? html`<a class="button primary" href=${add} @click=${(ev: MouseEvent) => follow(ev, add)}><ha-icon icon="mdi:plus"></ha-icon>${t("tonight.emptyAdd")}</a>` : nothing}
    </div>`;
  }

  private offer({ id, name, about, glass, photo }: OnOffer, choice: string) {
    const item = this.app.data.items.find((one) => one.id === id);
    const inside = html`${picture(this.app.hass, photo, glass, IN_LIST)}
      <span class="what"><span>${name}</span>${about ? html`<span class="muted">${about}</span>` : nothing}
        ${item?.location ? html`<swizzle-item-temperature .app=${this.app} .place=${item.location} .item=${item}></swizzle-item-temperature>` : nothing}</span>`;
    if (!item) return html`<div class="row">${inside}</div>`;
    const path = toPath("bar", "item", item.id);
    const serving = usualServing(this.app, item);
    return html`<div class="offer">
      <a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${inside}</a>
      <button aria-label=${t(serving === "bottle" ? "log.logBottleOf" : "log.logGlassOf", { name })} @click=${() => logServed(this.app, item, choice, serving, false)}>${t("log.log")}</button>
    </div>`;
  }

  static styles = [
    shared,
    listStyles,
    stateStyles,
    firstStyles,
    orderStyles,
    css`
      .first .use {
        padding: 4px 12px 4px 16px;
      }
      .first .use + .use {
        border-top: 1px solid var(--divider-color);
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .pick {
        margin-bottom: 12px;
      }
      h2 {
        margin: 20px 4px 8px;
      }
      p {
        margin: 0;
      }
      .offer {
        display: flex;
        align-items: center;
        border-top: 1px solid var(--divider-color);
      }
      .offer .row {
        flex: 1;
        min-width: 0;
      }
      .offer button {
        flex: none;
        margin-inline-end: 12px;
      }
      .inside {
        padding: 0 16px 12px;
      }
      .tools {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 12px;
      }
      .surprise {
        border-color: var(--primary-color);
      }
      .surprise h3 {
        margin: 0;
        padding: 12px 16px 0;
        font-size: 14px;
        font-weight: 500;
        color: var(--secondary-text-color);
      }
      .surprise button {
        margin: 0 16px 12px;
      }
      .empty {
        text-align: center;
        padding: 32px 16px;
      }
      .empty h2 {
        margin: 0 0 4px;
      }
      .empty p {
        margin: 0 0 16px;
      }
    `,
  ];
}
define("swizzle-tonight-view", TonightView);
