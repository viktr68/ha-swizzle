// Use these first (SPEC §7c): what is close to past its best, and what to make with it. The same rows on
// top of Tonight and on the dashboard card.

import { css, html, nothing } from "lit";
import { api, type Item } from "./api";
import type { App } from "./app";
import type { Home } from "./card-base";
import { openVersion } from "./drink-parts";
import { reason } from "./freshness.ts";
import { t } from "./i18n/index.ts";
import { ALL, inUse, itemName, stock } from "./model";
import { follow, toPath } from "./nav";
import type { Found, ToUse } from "./readiness";

/** `dismiss`: where there is a button for it. */
export function firstRow(home: Home, { item, drinks }: ToUse, choice: string, dismiss?: (item: Item) => void) {
  const { data, catalog } = home;
  const path = toPath("bar", "item", item.id);
  const name = itemName(item, catalog);
  const where = choice === ALL && inUse(data).length > 1 ? (data.bars.find((bar) => bar.id === item.bar_id)?.name ?? t("common.shared")) : "";
  const about = [item.label ? catalog.name(item.ingredient_id) : "", reason(item, data.fresh[item.id], catalog), where].filter(Boolean).join(" · ");
  return html`<div class="use">
    <span class="what">
      <a class="thing" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}><span>${name}</span><span class="muted">${about}</span></a>
      ${drinks.length ? html`<span class="for">${t("fresh.for")} ${drinks.map((found, i) => html`${i ? ", " : ""}${drinkLink(home, found)}`)}</span>` : nothing}
    </span>
    ${dismiss
      ? html`<button class="icon" title=${t("fresh.dismiss")} aria-label=${`${t("fresh.dismiss")}: ${name}`} @click=${() => dismiss(item)}><ha-icon icon="mdi:close"></ha-icon></button>`
      : nothing}
  </div>`;
}

/** With what stands in for what, and whether something has to be fetched. */
function drinkLink({ book, ready }: Home, { version, match }: Found) {
  const path = toPath("drinks", "drink", version.drink_id);
  const about = [match.fetch.length ? t("fresh.fetch") : "", match.swaps.length ? ready.swaps(match.swaps) : ""].filter(Boolean).join(", ");
  return html`<a href=${path} @click=${(ev: MouseEvent) => (openVersion(version), follow(ev, path))}>${book.drink(version.drink_id)!.name}</a>${about ? html` <span class="muted">(${about})</span>` : nothing}`;
}

/** Leave it out until it is bought or opened again. */
export async function dismissFirst({ hass, catalog, run, say }: App, item: Item) {
  if (!(await run(api.saveItem(hass, item.id, { not_first: true })))) return;
  say(t("fresh.dismissed", { name: itemName(item, catalog) }), () => run(api.saveItem(hass, item.id, stock(item))));
}

export const firstStyles = css`
  .use {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .use .what {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow-wrap: anywhere;
  }
  .use .thing {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 44px;
    color: inherit;
    text-decoration: none;
  }
  .use .muted {
    font-size: 13px;
  }
  .use .for {
    font-size: 14px;
    line-height: 28px;
  }
  .use .for a {
    color: var(--primary-color);
  }
  .use .icon {
    flex: none;
    width: 44px;
    min-height: 44px;
    padding: 0;
    border-radius: 50%;
  }
`;
