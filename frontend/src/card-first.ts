// The Use these first card (SPEC §7a, §7c): what is close to past its best, and what to make with it.

import { css, html, type TemplateResult } from "lit";
import { offer, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import { cut, type FirstConfig } from "./card-options.ts";
import { define } from "./define";
import { t } from "./i18n/index.ts";
import { toPath } from "./nav";
import { firstRow, firstStyles } from "./use-first";

class FirstCard extends SwizzleCard<FirstConfig> {
  static getConfigElement = () => document.createElement("swizzle-first-card-editor");
  static getStubConfig = (): Partial<FirstConfig> => ({});

  protected heading(home: Home, choice: string) {
    const bar = this.at(home, choice);
    return { title: bar ? `${t("fresh.title")} · ${bar}` : t("fresh.title"), path: toPath("tonight") };
  }

  protected body(home: Home, choice: string): TemplateResult {
    const { shown, more } = cut(home.ready.first(choice), this._config!.rows);
    if (!shown.length) return html`<p class="muted">${t("fresh.none")}</p>`;
    return html`<div class="rows">${shown.map((one) => firstRow(home, one, choice))}</div>
      ${this.more(more, toPath("tonight"))}`;
  }

  static styles = [
    SwizzleCard.styles,
    firstStyles,
    css`
      .rows {
        row-gap: 4px;
      }
      .use {
        align-items: flex-start;
      }
    `,
  ];
}

class FirstCardEditor extends SwizzleCardEditor<FirstConfig> {
  protected fields() {
    return this.rows("rows");
  }
}

define("swizzle-first-card", FirstCard);
define("swizzle-first-card-editor", FirstCardEditor);
offer("swizzle-first-card", "card.firstName", "card.firstAbout");
