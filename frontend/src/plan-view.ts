// An evening that is prepared (SPEC §7e): how many of what, who sees it, what to buy, and starting it.

import { LitElement, css, html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { api, type Plan, type PlanEntry, type PlanFields } from "./api";
import type { App } from "./app";
import { bottleLine } from "./batch-parts";
import { define } from "./define";
import "./delete-button";
import { listStyles, stateLine, stateStyles } from "./drink-parts";
import { eveningPath } from "./evening-parts";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { entryKey, onMenu, type OnMenu } from "./menus";
import { ALL } from "./model";
import { follow, leavePage, replacePage, toPath } from "./nav";
import "./needs";
import { numberField, numberStyles } from "./number-field";
import { picture } from "./photo";
import { isToday, MOST_GUESTS, MOST_OF_ONE, planBar, planName, planTime } from "./plans.ts";
import { shared } from "./styles";

class PlanView extends LitElement {
  static properties = { app: { attribute: false }, planId: { attribute: false } };
  app!: App;
  planId = "";
  /** What was changed here and is on its way to the server: the next change builds on it. */
  private sent: Partial<PlanFields> = {};

  private get plan(): Plan | undefined {
    const plan = this.app.data.plans.find((one) => one.id === this.planId);
    return plan && { ...plan, ...this.sent };
  }

  render() {
    const { app, plan } = this;
    if (!plan) return html`<div class="card"><p class="muted">${t("evening.gone")}</p></div>`;
    const { canEdit, data } = app;
    const edit = toPath("menus", "plan-edit", plan.id);
    const things = plan.entries.flatMap((entry) => {
      const one = onMenu(app, entry, plan.bar_id ?? ALL);
      return one ? [{ entry, one }] : [];
    });
    return html`
      <div class="card">
        <h2>${planName(plan)}</h2>
        <p class="muted">${[planTime(plan), data.bars.length > 1 || !plan.bar_id ? planBar(plan, data) : ""].filter(Boolean).join(" · ")}</p>
        ${plan.notes ? html`<p class="notes">${plan.notes}</p>` : nothing}
        ${canEdit ? numberField(t("menus.guests"), plan.guests, (guests) => this.change({ guests }), { shown: t("menus.guests"), min: 1, max: MOST_GUESTS }) : html`<p>${t("plan.guests", { count: plan.guests })}</p>`}
        ${canEdit
          ? html`<div class="actions">
              ${plan.bar_id ? html`<swizzle-delete-button ?main=${isToday(plan)} plain text=${t("plan.start")} sure=${t("plan.startSure")} yes=${t("plan.start")} @confirmed=${() => this.start(plan)}></swizzle-delete-button>` : nothing}
              <a class="button" href=${edit} @click=${(ev: MouseEvent) => follow(ev, edit)}><ha-icon icon="mdi:pencil"></ha-icon>${t("menus.edit")}</a>
            </div>`
          : nothing}
      </div>
      <h2 class="group">${t("plan.served")} <span class="muted">${things.length || ""}</span></h2>
      <div class="card list">
        ${things.length ? things.map(({ entry, one }) => this.row(plan, entry, one)) : html`<p class="muted none">${t("plan.none")}</p>`}
        ${things.length && canEdit ? html`<p class="muted none line">${t("plan.onMenuHint")}</p>` : nothing}
      </div>
      <div class="card">
        ${plan.bar_id
          ? html`<swizzle-needs .app=${app} .barId=${plan.bar_id} .question=${JSON.stringify([plan.id, plan.bar_id, plan.guests, plan.starts_at, plan.entries])} .ask=${() => this.needs(plan.id)}></swizzle-needs>`
          : html`<p class="muted">${t("plan.barGone", { name: plan.gone?.bar ?? "" })}</p>`}
      </div>
      ${canEdit
        ? html`<div class="card"><swizzle-delete-button text=${t("evening.delete")} @confirmed=${() => this.deletePlan(plan)}></swizzle-delete-button></div>`
        : nothing}
    `;
  }

  private row(plan: Plan, entry: PlanEntry, one: OnMenu) {
    const { canEdit, hass } = this.app;
    const path = one.drink ? toPath("drinks", "drink", one.drink.id) : one.item ? toPath("bar", "item", one.item.id) : "";
    const change = (values: Partial<PlanEntry>) => this.change({ entries: plan.entries.map((other) => (entryKey(other) === one.key ? { ...other, ...values } : other)) });
    const choice = plan.bar_id ?? ALL;
    return html`<div class="row">
      ${picture(hass, one.photo, one.glass, IN_LIST)}
      <span class="what">
        ${path ? html`<a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${one.name}</a>` : html`<span>${one.name}</span>`}
        ${one.bottle ? bottleLine(this.app, one.bottle.batch) : one.found ? stateLine(this.app, one.found, choice) : nothing}
        ${canEdit
          ? html`<label class="switch"><input type="checkbox" .checked=${live(entry.on_menu)} aria-label=${t("plan.onMenuOne", { name: one.name })} @change=${(ev: Event) => change({ on_menu: (ev.target as HTMLInputElement).checked })} />${t("plan.onMenu")}</label>`
          : entry.on_menu
            ? nothing
            : html`<span class="muted">${t("plan.hostOnly")}</span>`}
        ${one.off && entry.on_menu ? html`<span class="muted">${t("menus.offNow")}</span>` : nothing}
      </span>
      ${canEdit
        ? numberField(t("menus.howMany", { name: one.name }), entry.count ?? plan.guests, (n) => change({ count: n === plan.guests ? null : n }), { max: MOST_OF_ONE })
        : html`<span>${entry.count ?? plan.guests}</span>`}
    </div>`;
  }

  /** Once what was changed here is saved. */
  private saving: Promise<unknown> = Promise.resolve();
  private async needs(id: string) {
    await this.saving;
    return api.planNeeds(this.app.hass, id);
  }

  private async change(values: Partial<PlanFields>) {
    const { hass, run } = this.app;
    this.sent = { ...this.sent, ...values };
    const sent = this.sent;
    const saved = run(api.savePlan(hass, values, this.planId));
    this.saving = saved;
    this.requestUpdate();
    await saved;
    // A later change is still on its way otherwise.
    if (this.sent !== sent) return;
    this.sent = {};
    this.requestUpdate();
  }

  private async start(plan: Plan) {
    const { hass, run, say } = this.app;
    const evening = await run(api.startPlan(hass, plan.id, planName({ ...plan, starts_at: new Date().toISOString() })));
    if (!evening) return;
    say(t("evening.started"));
    replacePage(eveningPath(evening.id));
  }

  private async deletePlan(plan: Plan) {
    const { hass, run, say } = this.app;
    if ((await run(api.deletePlan(hass, plan.id))) === undefined) return;
    say(t("evening.deleted", { name: planName(plan) }));
    leavePage("menus");
  }

  static styles = [
    shared,
    listStyles,
    stateStyles,
    numberStyles,
    css`
      h2,
      .notes {
        overflow-wrap: anywhere;
      }
      p {
        margin: 0 0 8px;
      }
      .notes {
        white-space: pre-wrap;
      }
      .group {
        margin: 20px 4px 8px;
      }
      .none {
        margin: 0;
        padding: 16px;
      }
      .line {
        border-top: 1px solid var(--divider-color);
        padding: 12px 16px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .card > .actions {
        margin-top: 12px;
      }
      .what > a {
        color: inherit;
        text-decoration: none;
      }
      .switch {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 32px;
        margin: 0;
        font-size: 13px;
        cursor: pointer;
      }
      .switch input {
        flex: none;
        width: 18px;
        height: 18px;
        margin: 0;
        accent-color: var(--primary-color);
      }
      .row .number {
        margin: 0;
      }
      .row .number input:not([type="checkbox"]) {
        width: 68px;
      }
    `,
  ];
}
define("swizzle-plan-view", PlanView);
