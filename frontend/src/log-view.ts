// The Log tab (SPEC §7): what was made and served, the newest first.

import { LitElement, css, html, nothing } from "lit";
import type { App } from "./app";
import { showDate } from "./freshness.ts";
import { define } from "./define";
import { listStyles } from "./drink-parts";
import { t } from "./i18n/index.ts";
import { byDay, dayOf, NO_LOG_FILTERS, type LogFilters } from "./log";
import { follow, navigate, toPath } from "./nav";
import { yearNow } from "./stats";
import { pourRow, pourStyles } from "./pour-parts";
import { shared } from "./styles";

/** Kept while a pour is open, so back returns to the same list. */
const last = { ...NO_LOG_FILTERS };
/** Opens the log with only these. */
export function showInLog(what: string): void {
  Object.assign(last, NO_LOG_FILTERS, { what });
  navigate("log");
}

const PAGE = 100;

class LogView extends LitElement {
  static properties = { app: { attribute: false }, _filters: { state: true }, _show: { state: true } };
  app!: App;
  _filters: LogFilters = { ...last };
  _show = PAGE;

  private filter(change: Partial<LogFilters>) {
    this._filters = { ...Object.assign(last, change) };
    this._show = PAGE;
  }

  private day(day: string): string {
    const ago = (days: number) => dayOf(new Date(Date.now() - days * 864e5).toISOString());
    return day === ago(0) ? t("log.today") : day === ago(1) ? t("log.yesterday") : showDate(day);
  }

  render() {
    const { log } = this.app;
    if (!log.pours.length) return html`<div class="card empty"><h2>${t("log.emptyTitle")}</h2><p class="muted">${t("log.emptyText")}</p></div>`;
    const { what, who, rating } = this._filters;
    const found = log.filter(this._filters);
    const makers = log.makers();
    const [drinks, served] = [log.whats(false), log.whats(true)];
    const option = (value: string, name: string, chosen: string) => html`<option value=${value} ?selected=${value === chosen}>${name}</option>`;
    const select = (key: keyof LogFilters, label: string, options: unknown) =>
      html`<select aria-label=${label} @change=${(ev: Event) => this.filter({ [key]: (ev.target as HTMLSelectElement).value })}>${options}</select>`;
    const year = yearNow(this.app.data, this.app.hass);
    const link = (path: string, icon: string, text: string) => html`<a class="button" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}><ha-icon icon=${icon}></ha-icon>${text}</a>`;
    return html`
      <div class="actions links">
        ${link(toPath("log", "stats"), "mdi:chart-bar", t("stats.title"))}
        ${year ? link(toPath("log", "year", String(year)), "mdi:calendar-star", t("year.title", { year: String(year) })) : nothing}
      </div>
      <div class="card find">
        <div class="filters">
          ${select("what", t("log.what"), html`
            ${option("", t("log.everything"), what)}
            ${drinks.length && served.length ? html`${option("drinks", t("log.allDrinks"), what)}${option("served", t("log.allServed"), what)}` : nothing}
            ${drinks.length ? html`<optgroup label=${t("nav.drinks")}>${drinks.map((one) => option(one.what, one.name, what))}</optgroup>` : nothing}
            ${served.length ? html`<optgroup label=${t("item.serve")}>${served.map((one) => option(one.what, one.name, what))}</optgroup>` : nothing}`)}
          ${makers.length > 1 || who ? select("who", t("log.who"), html`${option("", t("log.anyone"), who)}${makers.map((one) => option(one.id, one.name, who))}`) : nothing}
          ${select("rating", t("log.rating"), html`
            ${option("", t("log.anyRating"), rating)}
            ${["5", "4", "3"].map((stars) => option(stars, stars === "5" ? t("log.stars", { n: 5 }) : t("log.andUp", { n: stars }), rating))}
            ${option("none", t("log.unrated"), rating)}`)}
        </div>
      </div>
      <p class="muted count" role="status">${found.length ? t("log.found", { count: found.length }) : t("log.noMatch")}</p>
      ${byDay(found.slice(0, this._show)).map(
        ({ day, pours }) => html`<h2>${this.day(day)}</h2>
          <div class="card list">${pours.map((pour) => pourRow(this.app, pour))}</div>`,
      )}
      ${found.length > this._show ? html`<button @click=${() => (this._show += PAGE)}>${t("log.more")}</button>` : nothing}
    `;
  }

  static styles = [
    shared,
    listStyles,
    pourStyles,
    css`
      h2 {
        margin: 16px 4px 8px;
        font-size: 16px;
      }
      .links {
        margin-bottom: 12px;
      }
      .links ha-icon {
        --mdc-icon-size: 20px;
      }
      .find {
        padding: 12px 16px;
      }
      .find select {
        margin: 0 0 4px;
      }
      .count {
        margin: 0 4px;
      }
      .empty {
        text-align: center;
        padding: 32px 16px;
      }
      .empty h2 {
        margin: 0 0 4px;
        font-size: 20px;
      }
      .empty p {
        margin: 0;
      }
    `,
  ];
}
define("swizzle-log-view", LogView);
