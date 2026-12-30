// The Want to make list (SPEC §7c), one for the household: drinks to try, and a beer or a wine by name.

import { LitElement, css, html, nothing } from "lit";
import { api, type Want } from "./api";
import type { App } from "./app";
import { showDate } from "./freshness.ts";
import { define } from "./define";
import { rememberedBar } from "./device.ts";
import { drinkRow, listStyles, stateStyles } from "./drink-parts";
import { t } from "./i18n/index.ts";
import { fold } from "./model";
import { shared } from "./styles";

class WantView extends LitElement {
  static properties = { app: { attribute: false } };
  app!: App;

  private name(want: Want): string {
    return this.app.book.drink(want.drink_id)?.name ?? want.text ?? "";
  }

  render() {
    const { data, book, canEdit } = this.app;
    const open = data.wants.filter((want) => !want.done_on);
    const done = data.wants.filter((want) => want.done_on).sort((a, b) => b.done_on!.localeCompare(a.done_on!));
    return html`
      <div class="card">
        <h2>${t("want.title")}</h2>
        <p class="muted">${t("want.hint")}</p>
        ${canEdit
          ? html`<form @submit=${this.add}>
              <input name="what" required maxlength="80" autocomplete="off" list="drinks" aria-label=${t("want.what")} placeholder=${t("want.what")} />
              <datalist id="drinks">${book.drinks.filter((drink) => !drink.hidden).map((drink) => html`<option value=${drink.name}></option>`)}</datalist>
              <button class="primary">${t("want.add")}</button>
            </form>`
          : nothing}
      </div>
      ${open.length ? open.map((want) => this.one(want)) : html`<div class="card"><p class="muted">${t("want.none")}</p></div>`}
      ${done.length
        ? html`<details class="card list">
            <summary>${t("want.doneList", { count: done.length })}</summary>
            ${done.map(
              (want) => html`<div class="row">
                <span class="what"><span>${this.name(want)}</span><span class="muted">${t("want.doneOn", { date: showDate(want.done_on!) })}</span></span>
                ${canEdit ? html`<button @click=${() => this.app.run(api.tickWant(this.app.hass, want.id, false))}>${t("want.again")}</button>${this.removeButton(want)}` : nothing}
              </div>`,
            )}
          </details>`
        : nothing}
    `;
  }

  private one(want: Want) {
    const { book, canEdit, data, ready, run, hass } = this.app;
    const drink = book.drink(want.drink_id);
    const by = data.people[want.created_by ?? ""];
    return html`<div class="card list">
      ${drink ? drinkRow(this.app, drink, ready.pick(rememberedBar()), { mark: false }) : html`<div class="row"><span class="what">${want.text}</span></div>`}
      <div class="below">
        ${canEdit
          ? html`<input aria-label=${`${t("want.note")}: ${this.name(want)}`} placeholder=${t("want.note")} maxlength="500" .value=${want.note ?? ""}
              @change=${(ev: Event) => run(api.saveWant(hass, want.id, { note: (ev.target as HTMLInputElement).value }))} />`
          : want.note
            ? html`<p>${want.note}</p>`
            : nothing}
        <div class="actions">
          ${canEdit ? html`<button @click=${() => this.tick(want)}><ha-icon icon="mdi:check"></ha-icon>${t("want.done")}</button>${this.removeButton(want)}` : nothing}
          ${by ? html`<span class="muted">${t("want.by", { name: by })}</span>` : nothing}
        </div>
      </div>
    </div>`;
  }

  private removeButton(want: Want) {
    return html`<button class="icon" aria-label=${t("want.remove", { name: this.name(want) })} @click=${() => this.remove_(want)}><ha-icon icon="mdi:close"></ha-icon></button>`;
  }

  private async add(ev: SubmitEvent) {
    ev.preventDefault();
    const form = ev.target as HTMLFormElement;
    const what = String(new FormData(form).get("what")).trim();
    if (!what) return;
    const { book, hass, run, say } = this.app;
    const drink = book.drinks.find((one) => [one.name, ...one.aliases].some((name) => fold(name) === fold(what)));
    if (!(await run(api.addWant(hass, drink ? { drink_id: drink.id } : { text: what })))) return;
    form.reset();
    say(t("want.added", { name: drink?.name ?? what }));
  }

  private async tick(want: Want) {
    const { hass, run, say } = this.app;
    if (await run(api.tickWant(hass, want.id, true))) say(t("want.ticked", { name: this.name(want) }), () => run(api.tickWant(hass, want.id, false)));
  }

  private async remove_(want: Want) {
    const { hass, run, say } = this.app;
    const name = this.name(want);
    const { drink_id, text, note } = want;
    if ((await run(api.deleteWant(hass, want.id))) === undefined) return;
    say(t("want.removed", { name }), want.done_on ? undefined : () => run(api.addWant(hass, { ...(drink_id ? { drink_id } : { text: text! }), ...(note && { note }) })));
  }

  static styles = [
    shared,
    listStyles,
    stateStyles,
    css`
      p {
        margin: 0 0 4px;
      }
      form {
        display: flex;
        gap: 8px;
        align-items: center;
        margin-top: 8px;
      }
      form input {
        margin: 0;
        flex: 1;
        min-width: 0;
      }
      .below {
        padding: 0 16px 12px;
      }
      .below input {
        margin: 0 0 8px;
      }
      .icon {
        width: 40px;
        padding: 0;
        flex: none;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .below .muted {
        margin-inline-start: auto;
        font-size: 13px;
      }
    `,
  ];
}
define("swizzle-want-view", WantView);
