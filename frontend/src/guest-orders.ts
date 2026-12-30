// "I'd like this one" on a guest's phone (SPEC §7b): the button under what is on the menu, and how it went with
// what was asked for. Plain elements and no inline `style`, as in guest-entry.ts.

import { html, nothing, type TemplateResult } from "lit/html.js";
import type { Page } from "./guest/frame.ts";
import type { MenuData, MenuEntry } from "./guest-picker.ts";
import { t, type Key } from "./i18n/index.ts";

/** What this phone asked for, as the server tells it (guest_menu.py). */
export interface Order {
  id: string;
  entry_id: string;
  state: "waiting" | "ready" | "declined";
}

/** As in orders.py. */
const LONGEST_NAME = 30;
/** Of those that are done with, only the latest are still worth seeing. */
const DONE_SHOWN = 3;

export const ORDER_CSS = `
.want { margin-top: .6rem; }
.want button + button { margin-left: .5rem; }
.want label { display: block; color: var(--soft); font-size: .95rem; margin-bottom: .6rem; }
.want input { display: block; margin-top: .25rem; }
.said { margin-top: .5rem; font-style: italic; color: var(--gold); }
.asked { list-style: none; }
.asked li { display: flex; align-items: center; padding: .5rem 0; min-height: 2.75rem; }
.asked li + li { border-top: 1px solid var(--line); }
.asked .text { flex: 1; min-width: 0; margin-right: .8rem; }
.asked .state { display: block; font-size: .95rem; font-style: italic; color: var(--soft); }
.asked .ready .state { color: var(--gold); font-weight: 700; }
`;

/** The server's word for why not, in the guest's language. */
export const refusal = (key: string): string => {
  const known = ["order_wait", "order_enough", "order_full", "order_out", "blind_over", "blind_enough"];
  return t(`guestMenu.${known.indexOf(key) >= 0 ? key : "failed"}` as Key);
};

/** What to show of what was asked for: all that waits, and the last few that are done with, in the order they were asked. */
export function shownOrders(orders: Order[]): Order[] {
  const done = orders.filter((one) => one.state !== "waiting").slice(-DONE_SHOWN);
  return orders.filter((one) => one.state === "waiting" || done.indexOf(one) >= 0);
}

export function ordering() {
  /** The entry the form is open under, and what was last said under one: by the entry and where it stands. */
  let open = "";
  let said = { at: "", text: "" };
  let busy = false;
  /** Kept for the next one, so it is typed once. */
  let name = "";
  /** What was asked for may have left the menu since. */
  const names: Record<string, string> = {};

  const ask = async (entry: MenuEntry, at: string, page: Page) => {
    if (busy) return;
    busy = true;
    said = { at: "", text: "" };
    page.draw();
    const refused = await page.send({ order: entry.id, ...(name.trim() ? { name: name.trim() } : {}) });
    busy = false;
    if (!refused) open = "";
    said = { at, text: refused ? refusal(refused) : t("guestMenu.asked") };
    page.draw();
  };

  const under = (entry: MenuEntry, data: MenuData, page: Page): TemplateResult | typeof nothing => {
    if (!data.ordering || page.large) return nothing;
    const at = `${page.place}-${entry.id}`;
    const show = (which: string) => {
      open = which;
      said = { at: "", text: "" };
      page.draw();
      if (which) (document.getElementById(`for-${at}`) as HTMLElement | null)?.focus();
    };
    return html`<div class="want">
      ${open === at
        ? html`<form
            @submit=${(ev: Event) => {
              ev.preventDefault();
              void ask(entry, at, page);
            }}
          >
            <label>${t("guestMenu.name")}
              <input id=${`for-${at}`} type="text" maxlength=${LONGEST_NAME} autocomplete="given-name" autocapitalize="words" .value=${name} @input=${(ev: Event) => (name = (ev.target as HTMLInputElement).value)} />
            </label>
            <button class="main" ?disabled=${busy}>${t("guestMenu.ask")}</button><button type="button" @click=${() => show("")}>${t("guestMenu.cancel")}</button>
          </form>`
        : html`<button aria-label=${`${t("guestMenu.like")}: ${entry.name}`} @click=${() => show(at)}>${t("guestMenu.like")}</button>`}
      <p class="said" role="status" ?hidden=${said.at !== at}>${said.at === at ? said.text : ""}</p>
    </div>`;
  };

  const list = (data: MenuData, page: Page): TemplateResult | typeof nothing => {
    data.entries.forEach((entry) => (names[entry.id] = entry.name));
    if (!data.ordering || page.large || !data.orders.length) return nothing;
    return html`<section class="box" aria-live="polite">
      <h2>${t("guestMenu.yours")}</h2>
      <ul class="asked">
        ${shownOrders(data.orders).map(
          (one) => html`<li class=${one.state}>
            <span class="text">${names[one.entry_id] ?? t("guestMenu.something")}<span class="state">${t(`guestMenu.${one.state}` as Key)}</span></span>
            ${one.state === "waiting" ? html`<button @click=${() => void page.send({ take_back: one.id })}>${t("guestMenu.takeBack")}</button>` : nothing}
          </li>`,
        )}
      </ul>
    </section>`;
  };

  return { under, list };
}
