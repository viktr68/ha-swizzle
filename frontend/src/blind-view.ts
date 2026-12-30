// A blind taste test's page (SPEC §7c): scoring it, running it, and what came out. What the viewer may not know
// yet isn't here to be drawn: the server doesn't send it.

import { LitElement, css, html, nothing } from "lit";
import { api, type BlindGuest, type BlindTest, type Scores } from "./api";
import type { App } from "./app";
import { averages, blindBar, blindDrink, blindName, numberName, whoScored } from "./blind-parts";
import { define } from "./define";
import "./delete-button";
import { showDate } from "./freshness.ts";
import { best } from "./guest-blind.ts";
import { language, t } from "./i18n/index.ts";
import { dayOf } from "./log";
import { follow, leavePage, toPath } from "./nav";
import "./stars";
import { starsOf } from "./stars";
import { shared } from "./styles";

const none = (count: number): Scores => Array.from({ length: count }, () => null);
const short = (stars: number): string => stars.toLocaleString(language(), { maximumFractionDigits: 1 });

class BlindView extends LitElement {
  static properties = { app: { attribute: false }, testId: { attribute: false }, _mine: { state: true }, _guest: { state: true }, _busy: { state: true } };
  app!: App;
  testId = "";
  /** What was just tapped, ahead of the data. */
  _mine?: { id: string; scores: Scores };
  /** The guest whose score is being written down. No id: a new one. */
  _guest?: { id?: string; name: string; scores: Scores };
  _busy = false;

  render() {
    const { data, log } = this.app;
    const test = data.blind_tests.find((one) => one.id === this.testId);
    if (!test) return html`<div class="card"><p class="muted">${t("blind.gone")}</p></div>`;
    const mine = test.created_by === data.access.user_id;
    const drink = blindDrink(this.app, test);
    const canDelete = test.revealed_at ? this.app.canEdit : this.app.canEdit && (mine || data.access.admin);
    return html`
      <div class="card">
        <h2>${blindName(test)}</h2>
        <p class="muted">
          ${[drink, test.revealed_at ? t("blind.revealed", { date: showDate(dayOf(test.revealed_at)) }) : "", mine ? "" : t("blind.by", { name: log.person(test.created_by) }), blindBar(data, test), t("blind.scored", { count: test.scored })].filter(Boolean).join(" · ")}
        </p>
        ${test.revealed_at ? this.outcome(test) : mine ? this.running(test) : this.scoring(test)}
      </div>
      ${test.revealed_at ? this.who(test) : mine && this.app.canEdit ? this.guests(test) : nothing}
      ${canDelete ? html`<div class="card"><swizzle-delete-button text=${t("blind.delete")} @confirmed=${() => this.delete(test)}></swizzle-delete-button></div>` : nothing}
    `;
  }

  // --- Until the reveal ------------------------------------------------------------

  private scoring(test: BlindTest) {
    const scores = this._mine?.id === test.id ? this._mine.scores : (test.yours ?? none(test.count));
    return html`<p>${t("blind.scoreText")}</p>
      ${this.fields(scores, (next) => {
        this._mine = { id: test.id, scores: next };
        void this.score(test, next);
      })}`;
  }

  private async score(test: BlindTest, scores: Scores) {
    const { hass, run } = this.app;
    await run(api.scoreBlind(hass, test.id, scores));
    // From here on the data says it, unless something was tapped since.
    if (this._mine?.scores === scores) this._mine = undefined;
  }

  private fields(scores: Scores, set: (scores: Scores) => void) {
    return html`<ul class="numbers">
      ${scores.map(
        (one, at) => html`<li role="group" aria-label=${t("blind.scoreOf", { number: `#${at + 1}` })}>
          <span class="no">#${at + 1}</span>
          <swizzle-stars .value=${one} @rated=${(ev: CustomEvent<number | null>) => set(scores.map((old, i) => (i === at ? ev.detail : old)))}></swizzle-stars>
        </li>`,
      )}
    </ul>`;
  }

  private running(test: BlindTest) {
    return html`<h3><ha-icon icon="mdi:eye-off-outline"></ha-icon>${t("blind.yours")}</h3>
      <ul class="numbers">
        ${test.numbers!.map((one, at) => html`<li><span class="no">#${at + 1}</span><span class="what">${numberName(this.app, one)}</span></li>`)}
      </ul>
      ${this.app.canEdit ? html`<swizzle-delete-button main .disabled=${this._busy} text=${t("blind.reveal")} sure=${t("blind.revealSure")} yes=${t("blind.reveal")} @confirmed=${() => this.reveal(test)}></swizzle-delete-button>` : nothing}`;
  }

  /** Those whose scores are written down for them. */
  private guests(test: BlindTest) {
    const guest = this._guest;
    const names = new Map(test.guests.map((one, at) => [one.id, one.name ?? t("blind.guest", { n: test.guests.slice(0, at + 1).filter((some) => !some.name).length })]));
    const edit = (one: BlindGuest) => (this._guest = { id: one.id, name: one.name ?? "", scores: one.scores });
    return html`<div class="card">
      <h3>${t("blind.guests")}</h3>
      <p class="muted">${t("blind.guestsText")}</p>
      ${test.guests.map(
        (one) => html`<div class="guest">
          <span class="what"><span>${names.get(one.id)}</span><span class="muted">${one.scores.map((score, at) => `#${at + 1}: ${score === null ? "–" : short(score)}`).join(" · ")}</span></span>
          <button aria-label=${`${t("menus.edit")}: ${names.get(one.id)}`} @click=${() => edit(one)}>${t("menus.edit")}</button>
        </div>`,
      )}
      ${guest
        ? html`<form @submit=${(ev: Event) => this.write(ev, test)}>
            <label>${t("blind.guestName")}<input maxlength="80" autocomplete="off" .value=${guest.name} @input=${(ev: Event) => (guest.name = (ev.target as HTMLInputElement).value)} /></label>
            ${this.fields(guest.scores, (scores) => (this._guest = { ...guest, scores }))}
            <div class="actions">
              <button class="primary" ?disabled=${this._busy || !guest.scores.some((one) => one !== null)}>${t("common.save")}</button>
              <button type="button" @click=${() => (this._guest = undefined)}>${t("common.cancel")}</button>
              ${guest.id ? html`<swizzle-delete-button @confirmed=${() => this.strikeOut(test, guest.id!)}></swizzle-delete-button>` : nothing}
            </div>
          </form>`
        : html`<button @click=${() => (this._guest = { name: "", scores: none(test.count) })}><ha-icon icon="mdi:plus"></ha-icon>${t("blind.addGuest")}</button>`}
    </div>`;
  }

  private async doing<T>(change: Promise<T>): Promise<T | undefined> {
    this._busy = true;
    const done = await this.app.run(change);
    this._busy = false;
    return done;
  }

  private async write(ev: Event, test: BlindTest) {
    ev.preventDefault();
    const { id, name, scores } = this._guest!;
    if (!this._busy && (await this.doing(api.writeDown(this.app.hass, test.id, name.trim() || null, scores, id))) !== undefined) this._guest = undefined;
  }

  private async strikeOut(test: BlindTest, id: string) {
    if ((await this.doing(api.strikeOut(this.app.hass, test.id, id))) !== undefined) this._guest = undefined;
  }

  private reveal(test: BlindTest) {
    this._guest = undefined;
    void this.doing(api.revealBlind(this.app.hass, test.id));
  }

  private async delete(test: BlindTest) {
    if ((await this.doing(api.deleteBlind(this.app.hass, test.id))) === undefined) return;
    this.app.say(t("blind.deleted"));
    leavePage("menus");
  }

  // --- After it ---------------------------------------------------------------------

  private outcome(test: BlindTest) {
    const { book, canEdit, data, log } = this.app;
    const found = averages(test.count, whoScored(test, (id) => log.person(id)).map((one) => one.scores));
    const top = best(found);
    return html`<ul class="numbers">
      ${test.numbers!.map((one, at) => {
        const { average, scores } = found[at];
        const version = book.version(one.version_id);
        const drink = version && book.drink(version.drink_id);
        const item = data.items.find((some) => some.id === one.item_id);
        const path = drink ? toPath("drinks", "drink", drink.id) : item ? toPath("bar", "item", item.id) : "";
        const name = numberName(this.app, one);
        return html`<li>
          <span class="no">#${at + 1}</span>
          <span class="what">
            <span>${path ? html`<a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${name}</a>` : name}</span>
            <span class="muted rated">${average === null ? t("blind.notScored") : html`${starsOf(average, 18)}<span>${short(average)} · ${t("log.ratings", { count: scores })}</span>`}</span>
            ${top !== null && average === top ? html`<span class="best"><ha-icon icon="mdi:trophy-outline"></ha-icon>${t("blind.best")}</span>` : nothing}
          </span>
          ${version && drink
            ? version === drink.house
              ? html`<span class="muted">${t("blind.isHouse")}</span>`
              : canEdit
                ? html`<button ?disabled=${this._busy} @click=${() => this.setHouse(version.id, version.name)}>${t("blind.setHouse")}</button>`
                : nothing
            : nothing}
        </li>`;
      })}
    </ul>`;
  }

  private async setHouse(id: string, name: string) {
    if ((await this.doing(api.setHouse(this.app.hass, id))) !== undefined) this.app.say(t("drinks.houseSet", { name }));
  }

  /** Side by side: a row for each who scored. */
  private who(test: BlindTest) {
    const all = whoScored(test, (id) => this.app.log.person(id));
    if (!all.length) return nothing;
    return html`<div class="card">
      <h3>${t("blind.who")}</h3>
      <div class="wide">
        <table>
          <thead><tr><td></td>${test.numbers!.map((_, at) => html`<th scope="col">#${at + 1}</th>`)}</tr></thead>
          <tbody>${all.map((one) => html`<tr><th scope="row">${one.name}</th>${one.scores.map((score) => html`<td>${score === null ? "–" : short(score)}</td>`)}</tr>`)}</tbody>
        </table>
      </div>
    </div>`;
  }

  static styles = [
    shared,
    css`
      h3 {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0 0 8px;
        font-size: 17px;
        font-weight: 500;
      }
      p {
        margin: 0 0 12px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .numbers {
        list-style: none;
        margin: 0 0 12px;
        padding: 0;
      }
      .numbers li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        min-height: 52px;
        padding: 4px 0;
        box-sizing: border-box;
      }
      .numbers li + li {
        border-top: 1px solid var(--divider-color);
      }
      .no {
        min-width: 32px;
        font-size: 18px;
        font-weight: 700;
        color: var(--primary-color);
      }
      .what {
        flex: 1 1 220px;
        min-width: 0;
        display: flex;
        flex-direction: column;
        overflow-wrap: anywhere;
      }
      .what a {
        color: inherit;
      }
      .rated {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0 8px;
      }
      .best {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 14px;
        font-weight: 500;
        color: var(--primary-color);
      }
      .guest {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 0;
        margin-bottom: 8px;
        border-bottom: 1px solid var(--divider-color);
      }
      .wide {
        overflow-x: auto;
      }
      table {
        border-collapse: collapse;
        min-width: 100%;
      }
      th,
      td {
        padding: 8px;
        text-align: center;
        font-weight: 400;
        border-bottom: 1px solid var(--divider-color);
      }
      thead th {
        font-weight: 700;
        color: var(--primary-color);
      }
      tbody th {
        text-align: start;
        overflow-wrap: anywhere;
        min-width: 90px;
      }
    `,
  ];
}
define("swizzle-blind-view", BlindView);
