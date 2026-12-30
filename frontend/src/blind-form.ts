// Setting up a blind taste test (SPEC §7c): what to taste, and which number each is.

import { LitElement, css, html, nothing } from "lit";
import { api, type Item } from "./api";
import type { App } from "./app";
import { blindPath } from "./blind-parts";
import { define } from "./define";
import { rememberedBar } from "./device.ts";
import { t } from "./i18n/index.ts";
import { ALL, itemName } from "./model";
import { leavePage, replacePage } from "./nav";
import { listStyles } from "./drink-parts";
import { shared } from "./styles";

type Kind = "versions" | "items";
/** As in blinds.py. */
const LEAST = 2;
const MOST: Record<Kind, number> = { versions: 4, items: 8 };

class BlindForm extends LitElement {
  static properties = { app: { attribute: false }, _kind: { state: true }, _drink: { state: true }, _chosen: { state: true }, _bar: { state: true }, _busy: { state: true } };
  app!: App;
  _kind: Kind = "versions";
  _drink = "";
  /** The ids, #1 first. */
  _chosen: string[] = [];
  /** Where it is held, when that was picked. */
  _bar = "";
  _busy = false;

  private get drinks() {
    return this.app.book.drinks.filter((drink) => drink.versions.length >= LEAST).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** What is on hand and served as it is; what is put away is not. */
  private get items(): Item[] {
    const { catalog, data } = this.app;
    const away = new Set(data.bars.filter((bar) => bar.away).map((bar) => bar.id));
    return data.items
      .filter((one) => one.serve && (one.status !== "out" || one.spares > 0) && !(one.bar_id && away.has(one.bar_id)))
      .sort((a, b) => itemName(a, catalog).localeCompare(itemName(b, catalog)));
  }

  private get bar(): string {
    const { ready } = this.app;
    const looked = ready.pick(this._bar || rememberedBar());
    return looked === ALL ? ready.used[0].id : looked;
  }

  private toggle(id: string) {
    const without = this._chosen.filter((one) => one !== id);
    if (without.length < this._chosen.length) this._chosen = without;
    else if (this._chosen.length < MOST[this._kind]) this._chosen = [...this._chosen, id];
  }

  private shuffle() {
    const all = [...this._chosen];
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    this._chosen = all;
  }

  render() {
    const { book, catalog, data, ready } = this.app;
    const { bar, drinks, items } = this;
    const kind = this._kind;
    const drink = book.drink(this._drink);
    const several = data.bars.length > 1;
    const choices =
      kind === "versions"
        ? (drink?.versions ?? []).map((one) => ({ id: one.id, name: one.name, about: one.by ? t("drinks.by", { name: one.by }) : "" }))
        : items.map((one) => ({
            id: one.id,
            name: itemName(one, catalog),
            about: [one.label ? catalog.name(one.ingredient_id) : "", one.producer, one.vintage, several ? (data.bars.find((bar) => bar.id === one.bar_id)?.name ?? "") : ""].filter(Boolean).join(" · "),
          }));
    const nothingToPick = kind === "versions" ? !drinks.length : items.length < LEAST;
    const enough = this._chosen.length >= LEAST;
    return html`<form class="card" @submit=${this.start}>
      <h2>${t("blind.start")}</h2>
      <p class="muted">${t("blind.startText")}</p>
      <label>${t("blind.name")}<input name="name" maxlength="80" /><span class="hint">${t("blind.nameHint")}</span></label>
      ${ready.used.length > 1
        ? html`<label>${t("menus.atBar")}
            <select @change=${(ev: Event) => (this._bar = (ev.target as HTMLSelectElement).value)}>
              ${ready.used.map((one) => html`<option value=${one.id} ?selected=${one.id === bar}>${one.name}</option>`)}
            </select>
            <span class="hint">${t("blind.barHint")}</span>
          </label>`
        : nothing}
      <h3>${t("blind.what")}</h3>
      <div class="choices" role="group" aria-label=${t("blind.what")}>
        ${(["versions", "items"] as const).map(
          (one) => html`<button type="button" aria-pressed=${one === kind} @click=${() => {
            this._kind = one;
            this._chosen = [];
          }}>${t(`blind.${one}`)}</button>`,
        )}
      </div>
      ${nothingToPick
        ? html`<p class="muted">${t(kind === "versions" ? "blind.noVersions" : "blind.noItems")}</p>`
        : kind === "versions"
          ? html`<label>${t("blind.drink")}
              <select @change=${(ev: Event) => {
                this._drink = (ev.target as HTMLSelectElement).value;
                this._chosen = [];
              }}>
                <option value="" ?selected=${!drink}>${t("blind.pick")}</option>
                ${drinks.map((one) => html`<option value=${one.id} ?selected=${one === drink}>${one.name}</option>`)}
              </select>
            </label>`
          : nothing}
      ${choices.length && !nothingToPick
        ? html`<p class="muted">${t("blind.order")} ${t("blind.from", { least: LEAST, most: MOST[kind] })}</p>
            <div class="pickings">
              ${choices.map((one) => {
                const at = this._chosen.indexOf(one.id);
                return html`<button type="button" class="picking" aria-pressed=${at >= 0} ?disabled=${at < 0 && this._chosen.length >= MOST[kind]} @click=${() => this.toggle(one.id)}>
                  <span class="no">${at >= 0 ? `#${at + 1}` : ""}</span>
                  <span class="what"><span>${one.name}</span>${one.about ? html`<span class="muted">${one.about}</span>` : nothing}</span>
                </button>`;
              })}
            </div>
            ${enough ? html`<div class="actions"><button type="button" @click=${() => this.shuffle()}><ha-icon icon="mdi:shuffle-variant"></ha-icon>${t("blind.shuffle")}</button></div>` : nothing}`
        : nothing}
      <div class="actions">
        <button class="primary" ?disabled=${this._busy || !enough}>${t("blind.go")}</button>
        <button type="button" @click=${() => leavePage("menus")}>${t("common.cancel")}</button>
      </div>
    </form>`;
  }

  private start = async (ev: SubmitEvent) => {
    ev.preventDefault();
    if (this._busy || this._chosen.length < LEAST) return;
    const { hass, run, say } = this.app;
    const name = String(new FormData(ev.target as HTMLFormElement).get("name")).trim() || null;
    const key = this._kind === "versions" ? "version_id" : "item_id";
    this._busy = true;
    const test = await run(api.startBlind(hass, name, this.bar, this._chosen.map((id) => ({ [key]: id }))));
    this._busy = false;
    if (!test) return;
    say(t("blind.started"));
    replacePage(blindPath(test.id));
  };

  static styles = [
    shared,
    listStyles,
    css`
      h2,
      p,
      .choices {
        margin-bottom: 12px;
      }
      p {
        margin-top: 0;
      }
      h3 {
        margin: 16px 0 8px;
        font-size: 17px;
        font-weight: 500;
      }
      .pickings {
        margin-bottom: 12px;
        border: 1px solid var(--divider-color);
        border-radius: 8px;
        overflow: hidden;
      }
      .picking {
        width: 100%;
        min-height: 52px;
        justify-content: flex-start;
        text-align: start;
        border: 0;
        border-radius: 0;
        color: var(--primary-text-color);
        font-weight: 400;
        font-size: 16px;
      }
      .picking + .picking {
        border-top: 1px solid var(--divider-color);
      }
      .picking:focus-visible {
        outline-offset: -2px;
      }
      .no {
        flex: none;
        width: 36px;
        font-weight: 700;
        color: var(--primary-color);
      }
      .picking .what {
        display: flex;
        flex-direction: column;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .actions {
        margin-top: 12px;
      }
    `,
  ];
}
define("swizzle-blind-form", BlindForm);
