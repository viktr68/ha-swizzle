// What guests asked for, on top of Tonight (SPEC §7b). Making one logs it like any other; the guest's name goes
// when the order does.

import { css, html, nothing } from "lit";
import { api, type Order } from "./api";
import type { App } from "./app";
import { bottleLine } from "./batch-parts";
import { t } from "./i18n/index.ts";
import { clock, entryOf, onMenu, type OnMenu } from "./menus";
import { follow, toPath } from "./nav";
import { IN_LIST } from "./glass-view";
import { picture } from "./photo";
import { logged, usualServing } from "./pour-parts";

/** Being settled, so a second tap does nothing. */
const busy = new Set<string>();

async function settle(order: Order, change: () => Promise<unknown>) {
  if (busy.has(order.id)) return;
  busy.add(order.id);
  await change();
  busy.delete(order.id);
}

const thing = (app: App, { version_id, item_id, ingredient_id, bar_id }: Order): OnMenu | undefined =>
  onMenu(app, { ...entryOf("version_id", ""), version_id, item_id, ingredient_id }, bar_id);

function made(app: App, order: Order, one: OnMenu | undefined) {
  const { hass, run } = app;
  void settle(order, async () => {
    const pour = await run(api.orderMade(hass, order.id, one?.item ? { serving: usualServing(app, one.item) } : one?.bottle && { batch_id: one.bottle.batch.id }));
    if (pour) logged(app, pour, one!.name);
  });
}

/** One order, with its buttons. `where`: say at which bar, when there are several. */
export function orderRow(app: App, order: Order, where = true) {
  const { hass, data, run } = app;
  const one = thing(app, order);
  // Where it has to be made: at each bar somebody else may be looking at the same list.
  const bar = where && data.bars.length > 1 ? data.bars.find((some) => some.id === order.bar_id) : undefined;
  // The bottle it is in, or else the recipe, opened for this order.
  const path = one?.bottle ? toPath("drinks", "batch", one.bottle.batch.id, order.id) : one?.version ? toPath("drinks", "make", one.version.id, order.id) : "";
  const inside = html`${one ? picture(hass, one.photo, one.glass, IN_LIST) : nothing}
    <span class="what">
      <span>${one?.name ?? t("orders.gone")}</span>
      ${order.name ? html`<span class="whom">${t("orders.forWhom", { name: order.name })}</span>` : nothing}
      ${bar ? html`<span class="where"><ha-icon .icon=${bar.icon}></ha-icon>${bar.name}</span>` : nothing}
      ${one?.bottle ? bottleLine(app, one.bottle.batch) : nothing}
      <span class="muted">${t("orders.at", { time: clock(order.at) })}</span>
    </span>`;
  return html`<div class="order">
    ${path ? html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${inside}</a>` : html`<div class="row">${inside}</div>`}
    <div class="settle">
      ${one ? html`<button class="primary" @click=${() => made(app, order, one)}>${t(one.version ? "orders.made" : one.item ? "orders.served" : "orders.done")}</button>` : nothing}
      <button @click=${() => void settle(order, () => run(api.declineOrder(hass, order.id)))}>${t("orders.decline")}</button>
    </div>
  </div>`;
}

export const orderCard = (app: App, orders: Order[]) =>
  orders.length
    ? html`<h2 class="orders">${t("orders.title")} <span class="muted">${orders.length}</span></h2>
        <div class="card list">${orders.map((order) => orderRow(app, order))}</div>`
    : nothing;

export const orderStyles = css`
  h2.orders {
    margin-top: 4px;
  }
  .order {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }
  .order + .order {
    border-top: 1px solid var(--divider-color);
  }
  .order .row {
    flex: 1 1 220px;
    min-width: 0;
  }
  .order .whom {
    font-weight: 500;
  }
  .order .where {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 500;
    --mdc-icon-size: 18px;
  }
  .settle {
    display: flex;
    gap: 8px;
    margin-inline-start: auto;
    padding: 4px 12px 12px;
  }
`;
