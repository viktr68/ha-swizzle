// Stats and your taste (SPEC §7c), from the Log. The server counts, by the day it is where the home is.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { api, PERIODS, type Period, type Stats } from "./api";
import type { App } from "./app";
import { blindRow } from "./blind-parts";
import { define } from "./define";
import { listStyles } from "./drink-parts";
import { showDate } from "./freshness.ts";
import { errorText, t, type Key } from "./i18n/index.ts";
import { itemName } from "./model";
import { follow, toPath } from "./nav";
import { apart, isEven, starsText, tasteRows, versionName } from "./stats";
import { barList, drinkLine, ratedText, statStyles } from "./stats-parts";
import { shared } from "./styles";

const NAMES: Record<Period, Key> = { "12m": "stats.months", year: "stats.thisYear", all: "stats.all" };
/** Rows at first; the rest after a tap. */
const AT_FIRST = 5;
/** Kept while the panel is open, so back returns to the same figures. */
let last: Period = "12m";
let kept: Stats | undefined;

class StatsView extends LitElement {
  static properties = { app: { attribute: false }, _period: { state: true }, _stats: { state: true }, _error: { state: true }, _open: { state: true } };
  app!: App;
  _period = last;
  _stats?: Stats = kept;
  _error = "";
  /** The lists shown whole. */
  _open: ReadonlySet<string> = new Set();
  private _turn = 0;
  private _of?: App["data"];

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("_period") && this._of === this.app.data) return;
    this._of = this.app.data;
    void this.load();
  }

  private async load() {
    const turn = ++this._turn;
    try {
      const found = await api.stats(this.app.hass, this._period);
      if (turn !== this._turn) return;
      this._stats = kept = found;
      this._error = "";
    } catch (err) {
      if (turn === this._turn) this._error = errorText(err);
    }
  }

  render() {
    const stats = this._stats;
    return html`
      <div class="choices pick" role="group" aria-label=${t("stats.period")}>
        ${PERIODS.map((one) => html`<button aria-pressed=${one === this._period} @click=${() => (this._period = last = one)}>${t(NAMES[one])}</button>`)}
      </div>
      ${this._error ? html`<div class="error-box" role="alert">${this._error}</div>` : nothing}
      ${stats ? this.figures(stats) : this._error ? nothing : html`<p class="muted">${t("common.loading")}</p>`}
    `;
  }

  private figures(stats: Stats) {
    const { app } = this;
    const { book, catalog, data } = app;
    const tests = data.blind_tests.filter((one) => stats.blind_tests.includes(one.id));
    const list = (title: string, hint: string, rows: unknown[]) => {
      const all = this._open.has(title) || rows.length <= AT_FIRST + 1;
      return rows.length
        ? html`<div class="card list"><div class="head"><h2>${title}</h2>${hint ? html`<p class="muted">${hint}</p>` : nothing}</div>${all ? rows : rows.slice(0, AT_FIRST)}
            ${all ? nothing : html`<button class="all" @click=${() => (this._open = new Set([...this._open, title]))}>${t("log.more")}</button>`}</div>`
        : nothing;
    };
    return html`
      ${stats.years.length
        ? html`<div class="years">
            ${stats.years.map((year) => {
              const path = toPath("log", "year", String(year));
              return html`<a class="button" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}><ha-icon icon="mdi:calendar-star"></ha-icon>${t("year.title", { year: String(year) })}</a>`;
            })}
          </div>`
        : nothing}
      <div class="card">
        <p class="muted">${stats.from ? t("stats.since", { date: showDate(stats.from) }) : t("stats.all")}</p>
        ${stats.made
          ? html`<p class="big">${t("stats.made", { count: stats.made })}</p>
              <p>${t("stats.different", { count: stats.drinks })}</p>
              <p class="muted">${t("stats.counted")}</p>`
          : html`<p>${t("stats.empty")}</p>`}
      </div>
      ${stats.made
        ? html`<div class="card">
              <h2>${t("stats.families")}</h2>
              <p class="muted">${t("stats.familiesHint")}</p>
              ${barList(stats.families.map(({ family, pours }) => ({ name: family ? t(`family.${family}` as Key) : t("stats.familyNone"), count: pours })))}
            </div>
            <div class="card">
              <h2>${t("stats.spirits")}</h2>
              ${barList(stats.spirits.map(({ ingredient_id, pours }) => ({ name: ingredient_id ? catalog.name(ingredient_id) : t("stats.spiritNone"), count: pours })))}
            </div>`
        : nothing}
      ${this.taste(stats.taste)}
      ${list(t("stats.most"), "", stats.most_made.map((one) => drinkLine(app, one, nothing, html`<span class="end">${t("stats.times", { count: one.pours })}</span>`)))}
      ${list(t("stats.best"), t("stats.bestHint"), stats.best.map((one) => drinkLine(app, one, ratedText(one))))}
      ${list(t("stats.served"), "", stats.best_served.map((one) => this.servedLine(one)))}
      ${list(`${t("stats.new")} (${stats.new.count})`, "", stats.new.drinks.map((one) => drinkLine(app, one, html`<span class="muted">${showDate(one.on)}</span>`)))}
      ${stats.won.length
        ? html`<div class="card">
            <h2>${t("stats.won")}</h2>
            <p class="muted">${t("stats.wonHint")}</p>
            ${stats.won.map((one) => {
              const drink = book.drink(one.drink_id);
              return html`<h3>${drink ? this.link(drink.name, toPath("drinks", "drink", drink.id)) : one.name}</h3>
                <ol>${one.versions.map((version, at) => html`<li><span class="version">${versionName(version, book)}${at === 0 && !isEven(one) ? html` <ha-icon icon="mdi:trophy-outline"></ha-icon>` : nothing}</span>${ratedText(version)}</li>`)}</ol>
                ${isEven(one) ? html`<p class="muted">${t("stats.even")}</p>` : nothing}`;
            })}
          </div>`
        : nothing}
      ${list(t("stats.blind"), t("stats.blindHint"), tests.map((one) => blindRow(app, one)))}
    `;
  }

  private link(name: string, path: string) {
    return html`<a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${name}</a>`;
  }

  private servedLine(one: Stats["best_served"][number]) {
    const { catalog } = this.app;
    const about = [one.label ? catalog.name(one.ingredient_id) : "", one.producer].filter(Boolean).join(" · ");
    return html`<div class="row plain"><span class="what"><span>${itemName(one, catalog)}</span>${about ? html`<span class="muted">${about}</span>` : nothing}${ratedText(one)}</span></div>`;
  }

  private taste(taste: Stats["taste"]) {
    const { high, rest } = taste;
    const card = (inside: unknown) => html`<div class="card"><h2>${t("stats.taste")}</h2>${inside}</div>`;
    if (!high || !rest) return card(html`<p class="muted">${t("stats.tasteWait", { needed: taste.needed, count: taste.pours })}</p>`);
    if (!high.pours) return card(html`<p class="muted">${t("stats.tasteSame", { count: rest.pours })}</p>`);
    const rows = tasteRows(taste);
    const most = Math.max(...rows.flatMap((one) => [one.high, one.rest]));
    const { more, less } = apart(rows);
    const named = (tastes: string[]) => tastes.map((one) => t(`taste.${one}` as Key)).join(", ");
    const bar = (value: number, rest: boolean, of: string) =>
      html`<span class="track" role="img" aria-label=${`${of}: ${starsText(value)}`} title=${`${of}: ${starsText(value)}`}><span class="fill ${rest ? "rest" : ""}" style=${`width:${(100 * value) / most}%`}></span></span>`;
    return card(html`
      <p class="muted">${t("stats.tasteHint", { stars: starsText(taste.average!) })}</p>
      <div class="sums">
        ${more.length ? html`<p>${t("stats.more", { tastes: named(more) })}</p>` : nothing}
        ${less.length ? html`<p>${t("stats.less", { tastes: named(less) })}</p>` : nothing}
        ${more.length || less.length ? nothing : html`<p>${t("stats.alike")}</p>`}
      </div>
      <p class="legend">
        <span><span class="key fill"></span>${t("stats.high")} <span class="muted">${t("stats.from", { count: high.pours })}</span></span>
        <span><span class="key fill rest"></span>${t("stats.rest")} <span class="muted">${t("stats.from", { count: rest.pours })}</span></span>
      </p>
      <ul class="tastes">
        ${rows.map((one) => html`<li><span class="name">${t(`taste.${one.taste}` as Key)}</span><span class="two">${bar(one.high, false, t("stats.high"))}${bar(one.rest, true, t("stats.rest"))}</span></li>`)}
      </ul>`);
  }

  static styles = [
    shared,
    listStyles,
    statStyles,
    css`
      .pick,
      .years {
        margin-bottom: 12px;
      }
      .years {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .big {
        font-size: 28px;
        line-height: 1.3;
      }
      .all {
        margin: 8px 16px 12px;
      }
      .tastes .name::first-letter {
        text-transform: uppercase;
      }
      .row.plain {
        padding-inline-start: 16px;
      }
      h3 {
        font-size: 15px;
        font-weight: 500;
        margin: 16px 0 0;
      }
      h3 a {
        color: inherit;
      }
      ol {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      ol li {
        padding: 4px 0;
      }
      .version {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        overflow-wrap: anywhere;
      }
      .version ha-icon {
        --mdc-icon-size: 18px;
      }
      .sums {
        margin: 12px 0;
      }
      .sums p {
        margin: 0;
      }
      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 20px;
        font-size: 14px;
      }
      .legend > span {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0 6px;
      }
      .key.fill {
        width: 14px;
        border-radius: 2px;
      }
      .tastes {
        list-style: none;
        margin: 8px 0 0;
        padding: 0;
      }
      .tastes li {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-top: 10px;
        font-size: 14px;
      }
      .tastes .name {
        display: block;
        flex: 0 0 84px;
        overflow-wrap: anywhere;
      }
      .two {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .track {
        display: block;
        min-height: 10px;
      }
    `,
  ];
}
define("swizzle-stats-view", StatsView);
