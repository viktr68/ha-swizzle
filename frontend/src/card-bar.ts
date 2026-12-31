// The Bar status card (SPEC §7a): what is past its best, what is out, and what runs low.

import { css, html, nothing } from "lit";
import { offer, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import { BAR_PARTS, cut, on, statusItems, type BarConfig } from "./card-options.ts";
import { define } from "./define";
import { reason } from "./freshness.ts";
import { IN_LIST } from "./glass-view";
import { language, t } from "./i18n/index.ts";
import { itemPic, picStyles } from "./ingredient-pic";
import { ALL, inUse, itemName } from "./model";
import { follow, toPath } from "./nav";

const NOTHING = { past: "card.nothingPast", out: "card.nothingOut", low: "card.nothingLow" } as const;

class BarCard extends SwizzleCard<BarConfig> {
  static getConfigElement = () => document.createElement("swizzle-bar-card-editor");
  static getStubConfig = (): Partial<BarConfig> => ({});

  /** With a picture on each row, names need the width. */
  getGridOptions() {
    return { columns: 12, min_columns: 4, rows: "auto" };
  }

  protected heading(home: Home, choice: string) {
    // Without what is past its best, it can say what it is about.
    const title = t(on(this._config!.show_past) || !on(this._config!.show_out) || !on(this._config!.show_low) ? "card.barTitle" : "card.barTitleWrong");
    return { title: [title, this.at(home, choice)].filter(Boolean).join(" · "), path: toPath("bar") };
  }

  protected body(home: Home, choice: string) {
    const shown = BAR_PARTS.filter((status) => on(this._config![`show_${status}`]));
    const parts = shown.map((status) => ({ status, items: statusItems(home.data, choice, status) })).filter((one) => one.items.length);
    if (!parts.length) return html`<p class="muted">${t(shown.length === 1 ? NOTHING[shown[0]] : shown.length === 2 && !shown.includes("past") ? "card.nothingWrong" : "card.nothingAtAll")}</p>`;
    return html`${parts.map(({ status, items }) => this.section(home, choice, status, items))}`;
  }

  private section({ data, catalog }: Home, choice: string, status: (typeof BAR_PARTS)[number], items: Home["data"]["items"]) {
    const several = choice === ALL && inUse(data).length > 1;
    const named = items.map((item) => ({ item, name: itemName(item, catalog) })).sort((a, b) => a.name.localeCompare(b.name, language()));
    const { shown, more } = cut(named, this._config!.rows);
    return html`<h3>${t(status === "past" ? "fresh.pastTitle" : `bar.${status}`)} · ${items.length}</h3>
      <div class="rows">
        ${shown.map(({ item, name }) => {
          const path = toPath("bar", "item", item.id);
          const where = several ? (data.bars.find((bar) => bar.id === item.bar_id)?.name ?? t("common.shared")) : "";
          const about = [item.label ? catalog.name(item.ingredient_id) : "", status === "past" ? reason(item, data.fresh[item.id], catalog) : "", where].filter(Boolean).join(" · ");
          return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
            ${itemPic(this.hass, catalog, item, IN_LIST)}
            <span class="what"><span>${name}</span>${about ? html`<span class="muted">${about}</span>` : nothing}</span>
          </a>`;
        })}
      </div>
      ${this.more(more, toPath(status === "out" ? "shopping" : "bar"))}`;
  }

  static styles = [
    SwizzleCard.styles,
    picStyles,
    css`
      ha-card {
        container-type: inline-size;
      }
      /* Half a section wide, or on a phone beside another card: the names go first. */
      @container (max-width: 220px) {
        .ipic {
          display: none;
        }
      }
    `,
  ];
}

class BarCardEditor extends SwizzleCardEditor<BarConfig> {
  protected fields() {
    return html`${this.check("show_past", "card.showPast")} ${this.check("show_out", "card.showOut")} ${this.check("show_low", "card.showLow")} ${this.rows("rows")}`;
  }
}

define("swizzle-bar-card", BarCard);
define("swizzle-bar-card-editor", BarCardEditor);
offer("swizzle-bar-card", "card.barName", "card.barAbout");
