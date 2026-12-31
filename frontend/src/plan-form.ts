// Preparing an evening, and changing one that is prepared (SPEC §7e): when, where, for how many, and what is served.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { api, type MenuEntry, type Plan, type PlanEntry, type PlanFields } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { rememberedBar } from "./device.ts";
import { listStyles } from "./drink-parts";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { fromField, toField } from "./log";
import { menuBar } from "./menu-bar.ts";
import { entryKey, onMenu, type OnMenu } from "./menus";
import { ALL } from "./model";
import { leavePage, replacePage, toPath } from "./nav";
import { picture } from "./photo";
import "./picker";
import { MOST_GUESTS, nextEvening, planned, withMenu } from "./plans.ts";
import { shared } from "./styles";

class PlanForm extends LitElement {
  static properties = { app: { attribute: false }, planId: { attribute: false }, from: { attribute: false }, _entries: { state: true }, _bar: { state: true }, _busy: { state: true } };
  app!: App;
  /** "new" for one that isn't there yet. */
  planId = "";
  /** The menu a new one starts from, by id. */
  from = "";
  _entries: PlanEntry[] = [];
  _bar = "";
  _busy = false;
  private when = "";

  private get plan(): Plan | undefined {
    return this.app.data.plans.find((one) => one.id === this.planId);
  }

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("planId") && !changed.has("from")) return;
    const { data, ready } = this.app;
    const menu = data.menus.find((one) => one.id === this.from);
    this._entries = this.plan ? [...this.plan.entries] : withMenu([], menu?.entries ?? []);
    const looked = ready.pick(rememberedBar());
    this._bar = this.plan ? (this.plan.bar_id ?? "") : (menuBar(menu, ready.used) ?? (looked === ALL ? ready.used[0].id : looked));
    this.when = this.plan ? toField(this.plan.starts_at) : nextEvening();
  }

  render() {
    const { plan } = this;
    if (!plan && this.planId !== "new") return html`<div class="card"><p class="muted">${t("evening.gone")}</p></div>`;
    const { data } = this.app;
    const bars = data.bars.filter((bar) => !bar.away || bar.id === plan?.bar_id);
    const menus = data.menus.filter((menu) => menu.entries.length).sort((a, b) => a.name.localeCompare(b.name));
    const things = this._entries.map((entry) => onMenu(this.app, entry, this._bar || ALL));
    return html`
      <form class="card" id="plan" @submit=${this.save}>
        <h2>${t(plan ? "evening.edit" : "plan.prepare")}</h2>
        ${plan ? nothing : html`<p class="muted">${t("plan.hint")}</p>`}
        <label>${t("plan.when")}<input name="starts_at" type="datetime-local" required .defaultValue=${this.when} /></label>
        <div class="pair">
          <label>${t("menus.guests")}<input name="guests" type="number" inputmode="numeric" min="1" max=${MOST_GUESTS} step="1" required .defaultValue=${String(plan?.guests ?? 6)} /></label>
          ${bars.length > 1 || !this._bar
            ? html`<label>${t("evening.bar")}
                <select required @change=${(ev: Event) => (this._bar = (ev.target as HTMLSelectElement).value)}>
                  ${plan && !plan.bar_id ? html`<option value="" ?selected=${!this._bar}>${plan.gone?.bar ?? ""}</option>` : nothing}
                  ${bars.map((bar) => html`<option value=${bar.id} ?selected=${bar.id === this._bar}>${bar.name}</option>`)}
                </select>
              </label>`
            : nothing}
        </div>
        <label>${t("evening.name")}<input name="name" maxlength="80" placeholder=${t("evening.nameHint")} .defaultValue=${plan?.name ?? ""} /></label>
        <label class="last">${t("evening.notes")}<textarea name="notes" rows="2" maxlength="5000" .defaultValue=${plan?.notes ?? ""}></textarea></label>
      </form>
      <h2 class="group">${t("plan.served")} <span class="muted">${this._entries.length || ""}</span></h2>
      <div class="card list">
        ${this._entries.length ? things.map((one, index) => (one ? this.row(one, index) : nothing)) : html`<p class="muted none">${t("plan.none")}</p>`}
      </div>
      <div class="card">
        <swizzle-picker .app=${this.app} .kinds=${true} .choice=${this._bar || ALL} .has=${new Set(this._entries.map(entryKey))}
          @picked=${(ev: CustomEvent<MenuEntry>) => (this._entries = [...this._entries, planned(ev.detail)])}></swizzle-picker>
        ${menus.length
          ? html`<label class="menu">${t("plan.fromMenu")}
              <select @change=${this.copy}>
                <option value="">${t("plan.pickMenu")}</option>
                ${menus.map((menu) => html`<option value=${menu.id}>${menu.name}</option>`)}
              </select>
              <span class="hint">${t("plan.fromMenuHint")}</span>
            </label>`
          : nothing}
      </div>
      <div class="actions save">
        <button class="primary" form="plan" ?disabled=${this._busy}>${t(plan ? "common.save" : "plan.save")}</button>
        <button type="button" @click=${() => leavePage("menus")}>${t("common.cancel")}</button>
      </div>
    `;
  }

  private row(one: OnMenu, index: number) {
    return html`<div class="row">
      ${picture(this.app.hass, one.photo, one.glass, IN_LIST)}
      <span class="what"><span>${one.name}</span>${one.off ? html`<span class="muted">${t("menus.offNow")}</span>` : nothing}</span>
      <button type="button" class="icon" aria-label=${t("menus.remove", { name: one.name })} @click=${() => (this._entries = this._entries.filter((_, i) => i !== index))}><ha-icon icon="mdi:close"></ha-icon></button>
    </div>`;
  }

  /** What is on a menu, after what is picked already. */
  private copy = (ev: Event) => {
    const field = ev.target as HTMLSelectElement;
    const menu = this.app.data.menus.find((one) => one.id === field.value);
    field.value = "";
    if (menu) this._entries = withMenu(this._entries, menu.entries);
  };

  private save = async (ev: SubmitEvent) => {
    ev.preventDefault();
    if (this._busy) return;
    const form = new FormData(ev.target as HTMLFormElement);
    const { hass, run, say } = this.app;
    const { plan } = this;
    const text = (key: string) => String(form.get(key)).trim() || null;
    const at = String(form.get("starts_at"));
    const values: Partial<PlanFields> = {
      name: text("name"),
      notes: text("notes"),
      guests: Number(form.get("guests")),
      entries: this._entries,
      ...(this._bar && { bar_id: this._bar }),
      ...((!plan || at !== toField(plan.starts_at)) && { starts_at: fromField(at) }),
    };
    this._busy = true;
    const saved = await run(api.savePlan(hass, values, plan?.id));
    this._busy = false;
    if (!saved) return;
    say(t("menus.saved"));
    if (plan) leavePage("menus");
    else replacePage(toPath("menus", "plan", saved.id));
  };

  static styles = [
    shared,
    listStyles,
    css`
      h2 {
        margin-bottom: 8px;
      }
      form p {
        margin: 0 0 12px;
      }
      .last {
        margin-bottom: 0;
      }
      .group {
        margin: 20px 4px 8px;
      }
      .none {
        margin: 0;
        padding: 16px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .icon {
        flex: none;
        width: 40px;
        padding: 0;
        border: 0;
      }
      .list .row {
        padding-inline-end: 4px;
      }
      .menu {
        margin: 16px 0 0;
      }
      .save {
        margin-bottom: 12px;
      }
    `,
  ];
}
define("swizzle-plan-form", PlanForm);
