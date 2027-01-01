// The Last made card (SPEC §7a): the latest from the log. For the household: it says who made it, and for whom.

import { html, type TemplateResult } from "lit";
import { offer, rowStyles, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import type { FirstConfig } from "./card-options.ts";
import { define } from "./define";
import { stateStyles } from "./drink-parts";
import { t } from "./i18n/index.ts";
import { ALL } from "./model";
import { toPath } from "./nav";
import { pourRow } from "./pour-parts";

/** How many, when the settings don't say. */
const USUAL = 5;

class LastCard extends SwizzleCard<FirstConfig> {
  static getConfigElement = () => document.createElement("swizzle-last-card-editor");
  static getStubConfig = (): Partial<FirstConfig> => ({});

  getGridOptions() {
    return { columns: 12, min_columns: 4, rows: "auto" };
  }

  protected heading(home: Home, choice: string) {
    return { title: [t("card.lastTitle"), this.at(home, choice)].filter(Boolean).join(" · "), path: toPath("log") };
  }

  /** A log only grows, so nothing is said of how much more there is. */
  protected body(home: Home, choice: string): TemplateResult {
    const app = this.app(home);
    const rows = Math.floor(Number(this._config!.rows));
    const shown = app.log.pours.filter((pour) => choice === ALL || pour.bar_id === choice).slice(0, rows > 0 ? rows : USUAL);
    if (!shown.length) return html`<p class="muted">${t("card.madeNone")}</p>`;
    return html`<div class="rows">${shown.map((pour) => pourRow(app, pour, { dated: true }))}</div>`;
  }

  static styles = [SwizzleCard.styles, stateStyles, rowStyles];
}

class LastCardEditor extends SwizzleCardEditor<FirstConfig> {
  protected fields() {
    return html`<label>${t("card.rows")}
      <input type="number" inputmode="numeric" min="1" max="50" placeholder=${USUAL} .value=${String(this._config!.rows ?? "")} @change=${(ev: Event) => {
        const typed = Math.floor(Number((ev.target as HTMLInputElement).value));
        this.change("rows", typed > 0 ? typed : undefined);
      }} />
    </label>`;
  }
}

define("swizzle-last-card", LastCard);
define("swizzle-last-card-editor", LastCardEditor);
offer("swizzle-last-card", "card.lastName", "card.lastAbout");
