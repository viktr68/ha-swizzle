// The Make screen (SPEC §7): one recipe in large type, to follow on a phone or a tablet propped on the
// bar. How many times, and which measure, are for the moment: nothing here is saved.

import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { api, MEASURES, type Measure } from "./api";
import type { App } from "./app";
import { batchLink } from "./batch-parts";
import { define } from "./define";
import { rememberedBar } from "./device.ts";
import { stateLine, stateStyles } from "./drink-parts";
import { howtoStyles, stepList } from "./howto-parts";
import { t, type Key } from "./i18n/index.ts";
import { picStyles } from "./ingredient-pic";
import { follow, leavePage, replacePage, toPath } from "./nav";
import { glassBlock, lineRows, toolsBlock } from "./recipe-parts";
import { logDrink, logged } from "./pour-parts";
import { guided, strengthText, type Version } from "./recipes";
import { recipeStyles, shared } from "./styles";
import { toolStyles } from "./tool-parts";

const TIMES = [1, 2, 3, 4, 6, 8];

interface Kept {
  times?: number;
  measure?: Measure;
}

class MakeView extends LitElement {
  static properties = { app: { attribute: false }, versionId: { attribute: false }, orderId: { attribute: false }, _times: { state: true }, _measure: { state: true }, _busy: { state: true } };
  app!: App;
  versionId = "";
  /** Opened for something a guest asked for (SPEC §7b), which is then what was made. */
  orderId = "";
  _times = 1;
  _measure?: Measure;
  _busy = false;
  private _awake?: { release(): Promise<void> };

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("versionId")) return;
    const { times, measure } = (history.state ?? {}) as Kept;
    this._times = times ?? 1;
    this._measure = measure;
  }

  /** Kept with this page in the browser's history, so it is as it was after adding something to the bar. */
  private keep(kept: Kept) {
    history.replaceState({ ...history.state, ...kept }, "");
    if (kept.times) this._times = kept.times;
    if (kept.measure) this._measure = kept.measure;
  }

  render() {
    const { book, data, canEdit, hass, ready } = this.app;
    const version = book.version(this.versionId);
    const drink = version && book.drink(version.drink_id);
    if (!version || !drink) return html`<div class="card"><p class="muted">${t("drinks.gone")}</p></div>`;
    const measure = this._measure ?? data.settings.units;
    const choice = ready.pick(rememberedBar());
    const found = ready.version(version.id, choice);
    const { match } = found;
    const have = canEdit ? found.bar.id : undefined;
    const tweak = toPath("drinks", "tweak", version.id);
    return html`
      <div class="card">
        <div class="title">
          <h2>${drink.name}</h2>
          ${drink.versions.length > 1 ? html`<span class="about">${version.name}</span>` : nothing}
        </div>
        ${match.state === "swap" ? stateLine(this.app, found, choice) : nothing}
        <div class="controls">
          ${this.orderId
            ? nothing
            : html`<div class="choices" role="group" aria-label=${t("make.times")}>
                ${TIMES.map((times) => html`<button aria-pressed=${times === this._times} @click=${() => this.keep({ times })}>×${times}</button>`)}
              </div>`}
          <div class="choices" role="group" aria-label=${t("recipe.measure")}>
            ${MEASURES.map((unit) => html`<button aria-pressed=${unit === measure} @click=${() => this.keep({ measure: unit })}>${unit}</button>`)}
          </div>
        </div>
        ${this._times * version.serves > 1 ? html`<p class="total" role="status">${t("make.total", { count: this._times * version.serves })}</p>` : nothing}
        <div class="top">
          <ul class="lines">${lineRows(version.lines, book, measure, this._times, { ready, found: match.lines, bar: found.bar.id, have }, { hass, side: 48 })}</ul>
          <div class="side">
            ${glassBlock(version, book, 160)}
            <span>${t(`ice.${version.ice}` as Key)}</span>
          </div>
        </div>
        ${version.garnish.length
          ? html`<h3>${t("recipe.garnish")}</h3>
              <ul class="lines">${lineRows(version.garnish.map((line) => ({ ...line, optional: false })), book, measure, this._times, { ready, found: match.garnish, bar: found.bar.id, have }, { hass, side: 48 })}</ul>`
          : nothing}
      </div>
      <div class="card">
        ${toolsBlock(version, book, 48)}
        ${stepList(guided(version, book, measure, this._times))}
        ${version.notes ? html`<p class="notes">${version.notes}</p>` : nothing}
        <p class="muted">${strengthText(version, book)}</p>
      </div>
      <div class="actions">
        <button class="primary made" ?disabled=${this._busy} @click=${() => this.made(version, choice)}><ha-icon icon="mdi:check"></ha-icon>${t("log.madeIt")}</button>
        ${canEdit ? html`<a class="button" href=${tweak} @click=${(ev: MouseEvent) => follow(ev, tweak, replacePage)}>${t("drinks.tweak")}</a>` : nothing}
        ${canEdit && !this.orderId ? batchLink(version, book) : nothing}
      </div>
    `;
  }

  /** The pour's page takes this one's place, so back goes to the drink. */
  private async made(version: Version, choice: string) {
    this._busy = true;
    if (this.orderId) {
      const { hass, book, run } = this.app;
      const pour = await run(api.orderMade(hass, this.orderId));
      if (pour) logged(this.app, pour, book.drink(version.drink_id)!.name);
      // Back to the queue, for the next one. Refused: somebody else was quicker.
      leavePage("tonight");
    } else await logDrink(this.app, version, choice, this._times, replacePage);
    this._busy = false;
  }

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener("visibilitychange", this.stayAwake);
    void this.stayAwake();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("visibilitychange", this.stayAwake);
    void this._awake?.release().catch(() => undefined);
    this._awake = undefined;
  }

  /** Keeps the screen on while a recipe is followed, where the browser allows it (only over https). */
  private stayAwake = async () => {
    const lock = (navigator as { wakeLock?: { request(type: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock;
    if (!lock || document.visibilityState !== "visible") return;
    try {
      const awake = await lock.request("screen");
      if (this.isConnected) this._awake = awake;
      else await awake.release();
    } catch {
      /* the screen goes dark as usual */
    }
  };

  static styles = [
    shared,
    recipeStyles,
    howtoStyles,
    toolStyles,
    stateStyles,
    picStyles,
    css`
      .state {
        margin-bottom: 12px;
        font-size: 16px;
      }
      button.made {
        min-height: 56px;
        padding: 0 28px;
        border-radius: 28px;
        font-size: 20px;
      }
      .title {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 0 12px;
        margin-bottom: 8px;
      }
      h2 {
        font-size: 30px;
        margin: 0;
      }
      h3 {
        margin-top: 16px;
      }
      .controls {
        display: flex;
        flex-wrap: wrap;
        gap: 12px 24px;
        margin-bottom: 12px;
      }
      .controls button {
        min-width: 44px;
        min-height: 44px;
        padding: 0 10px;
        font-size: 16px;
      }
      .total {
        margin: 0 0 8px;
        font-size: 18px;
      }
      .top {
        display: flex;
        gap: 12px;
      }
      .lines {
        --side: 48px;
      }
      .top .lines {
        flex: 1;
        min-width: 0;
      }
      /* No wider than the glass, or a long text beside it squeezes the amounts. */
      .side {
        flex: none;
        max-width: 160px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        text-align: center;
        font-size: 17px;
      }
      .lines li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        padding: 8px 0;
        font-size: 22px;
        line-height: 1.25;
      }
      .lines .amount {
        flex: 1;
        font-size: 26px;
        font-weight: 600;
      }
      .lines .what {
        flex: 1 1 100%;
      }
      .lines .about,
      .lines .atbar {
        font-size: 16px;
      }
      .steps {
        font-size: 22px;
        line-height: 1.35;
      }
      .steps li {
        padding: 6px 0;
      }
      .needs h4 {
        margin-top: 0;
        font-size: 16px;
      }
      .tools li {
        font-size: 18px;
      }
      .notes {
        font-size: 18px;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .glassblock {
        max-width: 160px;
      }
      @media (max-width: 420px) {
        /* Two beside each other, so that the steps aren't pushed down. */
        .tools li {
          gap: 8px;
          font-size: 15px;
        }
        .side {
          max-width: 124px;
        }
        .glassblock {
          max-width: 112px;
        }
        .glassblock img {
          width: 112px;
          height: 112px;
        }
      }
      @media (max-width: 699px) {
        .lines .pictured {
          align-items: center;
        }
        .lines .pictured .amount,
        .lines .pictured .what {
          padding-top: 0;
        }
      }
      @media (min-width: 700px) {
        .lines li {
          flex-wrap: nowrap;
        }
        .lines .what {
          flex: 1;
        }
        .lines .amount {
          flex: 0 0 140px;
        }
      }
    `,
  ];
}
define("swizzle-make-view", MakeView);
