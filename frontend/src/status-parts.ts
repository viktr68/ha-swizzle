// Have, low or out in one tap (SPEC §6): on every row of the Bar, and first on an item's own page, where a label on
// the bottle leads (§7c).

import { css, html, nothing } from "lit";
import { api, STATUSES, type Item, type Status } from "./api";
import type { App } from "./app";
import { t } from "./i18n/index.ts";
import { itemName, stock } from "./model";
import { listOffer } from "./shopping-list";

export async function setStatus(app: App, item: Item, status: Status) {
  if (item.status === status) return;
  const { hass, catalog, run, say } = app;
  if (!(await run(api.setStatus(hass, item.id, status)))) return;
  // A slip of the thumb loses nothing: undo puts the count, the amount and the dates back too.
  say(t("bar.statusSet", { name: itemName(item, catalog), status: t(`bar.${status}`) }), () => run(api.saveItem(hass, item.id, stock(item))), listOffer(app, item, status));
}

export const statusButtons = (app: App, item: Item) =>
  html`<div class="status" role="group" aria-label=${t("bar.statusOf", { name: itemName(item, app.catalog) })}>
    ${STATUSES.map((status) => html`<button class=${status} aria-pressed=${item.status === status} ?disabled=${!app.canEdit} @click=${() => setStatus(app, item, status)}>${t(`bar.${status}`)}</button>`)}
  </div>`;

/** It ran out, and there is another one. */
export const spareOffer = (app: App, item: Item) =>
  item.status === "out" && item.spares && app.canEdit
    ? html`<div class="spare">
        ${t("bar.sparesLeft", { count: item.spares })}
        <button @click=${() => app.run(api.openSpare(app.hass, item.id))}>${t("bar.openSpare")}</button>
      </div>`
    : nothing;

export const statusStyles = css`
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
`;
