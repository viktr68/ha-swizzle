// Your year (SPEC §7c): a look back from December on, at which drinks and which occasions, never at how much.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { api, type Year } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { listStyles } from "./drink-parts";
import { eveningRow } from "./evening-parts";
import { errorText, t } from "./i18n/index.ts";
import { follow, replacePage, toPath } from "./nav";
import "./photo";
import { changedMost } from "./stats";
import { drinkLine, ratedText, statStyles } from "./stats-parts";
import { shared } from "./styles";

/** Photos at first; the rest after a tap. */
const PHOTOS = 12;

class YearView extends LitElement {
  static properties = { app: { attribute: false }, year: { attribute: false }, _found: { state: true }, _error: { state: true }, _all: { state: true } };
  app!: App;
  /** As the address has it. */
  year = "";
  _found?: Year;
  _error = "";
  _all = false;
  private _turn = 0;
  private _of?: App["data"];

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("year") && this._of === this.app.data) return;
    if (changed.has("year")) {
      this._found = undefined;
      this._all = false;
    }
    this._of = this.app.data;
    void this.load();
  }

  private async load() {
    const turn = ++this._turn;
    try {
      const found = await api.year(this.app.hass, Number(this.year) || 1);
      if (turn !== this._turn) return;
      this._found = found;
      this._error = "";
    } catch (err) {
      if (turn === this._turn) this._error = errorText(err);
    }
  }

  render() {
    const found = this._found;
    if (this._error) return html`<div class="error-box" role="alert">${this._error}</div>`;
    if (!found) return html`<p class="muted">${t("common.loading")}</p>`;
    return html`
      <h1>${t("year.title", { year: this.year })}</h1>
      ${found.years.length > 1 || (found.years.length && !found.there)
        ? html`<div class="choices pick" role="group" aria-label=${t("year.which")}>
            ${found.years.map((one) => html`<button aria-pressed=${String(one) === this.year} @click=${() => replacePage(toPath("log", "year", String(one)))}>${one}</button>`)}
          </div>`
        : nothing}
      ${found.there ? this.lookBack(found) : html`<div class="card"><p class="muted">${t(found.waits ? "year.notYet" : "year.none", { year: this.year })}</p></div>`}
    `;
  }

  private lookBack(found: Extract<Year, { there: true }>) {
    const { app } = this;
    const { book, data, hass } = app;
    const evenings = found.evenings.map((id) => data.evenings.find((one) => one.id === id)).filter((one) => one !== undefined);
    const changed = changedMost(found.versions, book, data.settings.units);
    const list = (title: string, rows: unknown[]) => (rows.length ? html`<div class="card list"><div class="head"><h2>${title}</h2></div>${rows}</div>` : nothing);
    const drink = changed && book.drink(changed.version.drink_id)!;
    const path = drink ? toPath("drinks", "drink", drink.id) : "";
    const photos = this._all ? found.photos : found.photos.slice(0, PHOTOS);
    return html`
      ${found.photos.length
        ? html`<div class="card">
            <h2>${t("year.photos", { count: found.photos.length })}</h2>
            <div class="photos">${photos.map((id) => html`<swizzle-photo .hass=${hass} .photoId=${id}></swizzle-photo>`)}</div>
            ${photos.length < found.photos.length ? html`<button @click=${() => (this._all = true)}>${t("log.more")}</button>` : nothing}
          </div>`
        : nothing}
      ${list(t("stats.best"), found.best.map((one) => drinkLine(app, one, ratedText(one))))}
      ${list(t("year.most"), found.most_made ? [drinkLine(app, found.most_made)] : [])}
      ${list(t("year.favourites"), found.favourites.flatMap((id) => this.favourite(id)))}
      ${changed
        ? html`<div class="card">
            <h2>${t("year.changed")}</h2>
            <p><a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${drink!.name}: ${changed.version.name}</a></p>
            <p class="muted">${t("year.changedFrom", { name: changed.from.name })}</p>
            <ul>${changed.changes.map((one) => html`<li>${one}</li>`)}</ul>
          </div>`
        : nothing}
      ${list(t("year.tried", { count: found.new.count }), found.new.drinks.map((one) => drinkLine(app, one)))}
      ${list(t("year.evenings", { count: evenings.length }), evenings.map((one) => eveningRow(app, one, { counted: false })))}
    `;
  }

  private favourite(id: string) {
    const { app } = this;
    const version = app.book.version(id);
    const drink = version && app.book.drink(version.drink_id);
    if (!drink) return [];
    const about = drink.versions.length > 1 ? html`<span class="muted">${version.name}</span>` : nothing;
    return [drinkLine(app, { drink_id: drink.id, name: null }, about, nothing, version)];
  }

  static styles = [
    shared,
    listStyles,
    statStyles,
    css`
      h1 {
        margin: 4px 4px 12px;
        font-size: 24px;
        font-weight: 500;
      }
      .pick {
        margin-bottom: 12px;
      }
      .photos {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
        gap: 6px;
        margin: 12px 0 8px;
      }
      .photos swizzle-photo {
        aspect-ratio: 1;
      }
      ul {
        margin: 8px 0 0;
        padding-inline-start: 20px;
      }
      a:not(.row) {
        color: var(--primary-color);
      }
    `,
  ];
}
define("swizzle-year-view", YearView);
