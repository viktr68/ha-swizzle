// The Buy next card (SPEC §7a): what one purchase would open up, for the household as a whole. It only shows.

import { html, nothing, type TemplateResult } from "lit";
import { offer, rowStyles, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import { cut, type FirstConfig } from "./card-options.ts";
import { define } from "./define";
import { stateStyles, wantMark } from "./drink-parts";
import { IN_LIST } from "./glass-view";
import { language, t } from "./i18n/index.ts";
import { ingredientPic, picStyles } from "./ingredient-pic";
import { follow, ingredientPath, toPath } from "./nav";

/** As many drinks as are named in a row. */
const NAMED = 4;

class NextCard extends SwizzleCard<FirstConfig> {
  static getConfigElement = () => document.createElement("swizzle-next-card-editor");
  static getStubConfig = (): Partial<FirstConfig> => ({ rows: 5 });

  getGridOptions() {
    return { columns: 12, min_columns: 4, rows: "auto" };
  }

  protected heading() {
    return { title: t("shopping.next"), path: toPath("shopping") };
  }

  protected body({ book, catalog, ready }: Home): TemplateResult {
    const found = ready.matches.buy_next
      .map((one) => ({ ...one, versions: one.versions.flatMap((id) => book.version(id) ?? []) }))
      .filter((one) => one.versions.length);
    const { shown, more } = cut(found, this._config!.rows);
    if (!shown.length) return html`<p class="muted">${t("shopping.nextNone")}</p>`;
    return html`<div class="rows">
        ${shown.map(({ ingredient_id, versions, wanted }) => {
          const path = ingredientPath(ingredient_id);
          const names = [...new Set(versions.map((one) => ready.versionName(one)))].sort((a, b) => a.localeCompare(b, language()));
          return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
            ${ingredientPic(this.hass, catalog, ingredient_id, IN_LIST)}
            <span class="what">
              <span>${catalog.name(ingredient_id)}</span>
              <span class="muted">${t("shopping.opens", { count: versions.length })}</span>
              <span class="muted">${names.slice(0, NAMED).join(", ")}${names.length > NAMED ? "…" : ""}</span>
              ${versions.some((one) => wanted.includes(one.drink_id)) ? wantMark() : nothing}
            </span>
          </a>`;
        })}
      </div>
      ${this.more(more, toPath("shopping"))}`;
  }

  static styles = [SwizzleCard.styles, stateStyles, picStyles, rowStyles];
}

class NextCardEditor extends SwizzleCardEditor<FirstConfig> {
  protected atBars = false;
  protected fields() {
    return this.rows("rows");
  }
}

define("swizzle-next-card", NextCard);
define("swizzle-next-card-editor", NextCardEditor);
offer("swizzle-next-card", "card.nextName", "card.nextAbout");
