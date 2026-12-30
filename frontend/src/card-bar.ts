// The Bar status card (SPEC §7a): what is out, and what runs low.

import { html, nothing } from "lit";
import { offer, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import { cut, on, statusItems, type BarConfig } from "./card-options.ts";
import { define } from "./define";
import { language, t } from "./i18n/index.ts";
import { ALL, inUse, itemName } from "./model";
import { follow, toPath } from "./nav";

class BarCard extends SwizzleCard<BarConfig> {
  static getConfigElement = () => document.createElement("swizzle-bar-card-editor");
  static getStubConfig = (): Partial<BarConfig> => ({});

  protected heading(home: Home, choice: string) {
    return { title: this.at(home, choice) || t("nav.bar"), path: toPath("bar") };
  }

  protected body(home: Home, choice: string) {
    const shown = (["out", "low"] as const).filter((status) => on(this._config![`show_${status}`]));
    const parts = shown.map((status) => ({ status, items: statusItems(home.data, choice, status) })).filter((one) => one.items.length);
    if (!parts.length) return html`<p class="muted">${t(shown.length === 1 ? (shown[0] === "out" ? "card.nothingOut" : "card.nothingLow") : "card.nothingWrong")}</p>`;
    return html`${parts.map(({ status, items }) => this.section(home, choice, status, items))}`;
  }

  private section({ data, catalog }: Home, choice: string, status: "out" | "low", items: Home["data"]["items"]) {
    const several = choice === ALL && inUse(data).length > 1;
    const named = items.map((item) => ({ item, name: itemName(item, catalog) })).sort((a, b) => a.name.localeCompare(b.name, language()));
    const { shown, more } = cut(named, this._config!.rows);
    return html`<h3>${t(`bar.${status}`)} · ${items.length}</h3>
      <div class="rows">
        ${shown.map(({ item, name }) => {
          const path = toPath("bar", "item", item.id);
          const where = several ? (data.bars.find((bar) => bar.id === item.bar_id)?.name ?? t("common.shared")) : "";
          const about = [item.label ? catalog.name(item.ingredient_id) : "", where].filter(Boolean).join(" · ");
          return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
            <span class="what"><span>${name}</span>${about ? html`<span class="muted">${about}</span>` : nothing}</span>
          </a>`;
        })}
      </div>
      ${this.more(more, toPath(status === "out" ? "shopping" : "bar"))}`;
  }
}

class BarCardEditor extends SwizzleCardEditor<BarConfig> {
  protected fields() {
    return html`${this.check("show_out", "card.showOut")} ${this.check("show_low", "card.showLow")} ${this.rows("rows")}`;
  }
}

define("swizzle-bar-card", BarCard);
define("swizzle-bar-card-editor", BarCardEditor);
offer("swizzle-bar-card", "card.barName", "card.barAbout");
