// An evening in a list and on top of Tonight (SPEC §7c).

import { html, nothing } from "lit";
import type { Evening, Plan } from "./api";
import type { App } from "./app";
import { t } from "./i18n/index.ts";
import { eveningBar, eveningMenu, eveningName, eveningTime, isOn, poursOf } from "./menus";
import { follow, toPath } from "./nav";
import { planBar, planName, planTime } from "./plans.ts";
import { starsOf } from "./stars";

export const eveningPath = (id: string): string => toPath("menus", "evening", id);

/** `where`: say the bar and the menu too. */
/** `counted`: say how much is in the log from it. */
export function eveningRow(app: App, evening: Evening, { counted = true } = {}) {
  const { data, log } = app;
  const path = eveningPath(evening.id);
  const pours = poursOf(evening, log.pours);
  const rated = log.rated(pours);
  const time = eveningTime(evening);
  const about = [data.bars.length > 1 ? eveningBar(evening, data) : "", eveningMenu(evening, data)?.name ?? evening.gone?.menu ?? "", counted && pours.length ? t("evening.count", { count: pours.length }) : ""];
  return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
    <ha-icon icon=${isOn(evening) ? "mdi:party-popper" : "mdi:calendar"}></ha-icon>
    <span class="what">
      <span>${eveningName(evening)}</span>
      <span class="muted">${time}</span>
      ${about.some(Boolean) ? html`<span class="muted">${about.filter(Boolean).join(" · ")}</span>` : nothing}
    </span>
    ${rated ? starsOf(rated.stars) : nothing}
  </a>`;
}

/** One that is prepared (SPEC §7e). */
export function planRow({ data }: App, plan: Plan) {
  const path = toPath("menus", "plan", plan.id);
  const about = [data.bars.length > 1 ? planBar(plan, data) : "", t("plan.guests", { count: plan.guests })];
  return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
    <ha-icon icon="mdi:clipboard-check-outline"></ha-icon>
    <span class="what">
      <span>${planName(plan)}</span>
      <span class="muted">${planTime(plan)}</span>
      <span class="muted">${about.filter(Boolean).join(" · ")}</span>
    </span>
  </a>`;
}
