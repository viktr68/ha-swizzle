// The In the freezer card (SPEC §7a): what is mixed ahead, and what stands in the place that is the freezer.

import { html, nothing, type TemplateResult } from "lit";
import { batchRow } from "./batch-parts";
import { offer, rowStyles, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import { freezerOf, frozenBatches, frozenItems, NO_PLACE, type FreezerConfig } from "./card-options.ts";
import { define } from "./define";
import { stateStyles } from "./drink-parts";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { itemPic, picStyles } from "./ingredient-pic";
import { ALL, byName, inUse, itemName } from "./model";
import { follow, toPath } from "./nav";
import { amountText } from "./recipes";
import { fromMl } from "./units";

class FreezerCard extends SwizzleCard<FreezerConfig> {
  static getConfigElement = () => document.createElement("swizzle-freezer-card-editor");
  static getStubConfig = (): Partial<FreezerConfig> => ({});

  getGridOptions() {
    return { columns: 12, min_columns: 4, rows: "auto" };
  }

  private freezer({ data }: Home) {
    return freezerOf(data.settings.locations, this._config!.place);
  }

  protected heading(home: Home, choice: string) {
    const freezer = this.freezer(home);
    return { title: [t(freezer ? "card.freezerTitle" : "batch.list"), this.at(home, choice)].filter(Boolean).join(" · "), path: freezer ? toPath("bar", "place", freezer) : toPath("bar") };
  }

  protected body(home: Home, choice: string): TemplateResult {
    const { catalog, data } = home;
    const freezer = this.freezer(home);
    const batches = frozenBatches(data, choice, freezer);
    const items = frozenItems(data, choice, freezer).map((item) => ({ item, name: itemName(item, catalog) })).sort(byName);
    if (!batches.length && !items.length) return html`<p class="muted">${t(freezer ? "card.freezerNone" : "card.batchesNone")}</p>`;
    const several = choice === ALL && inUse(data).length > 1;
    const unit = data.settings.units;
    return html`
      ${batches.length ? html`${items.length ? html`<h3>${t("batch.list")}</h3>` : nothing}<div class="rows">${batches.map((one) => batchRow(this.app(home), one, choice))}</div>` : nothing}
      ${items.length
        ? html`${batches.length ? html`<h3>${t("card.freezerRest")}</h3>` : nothing}<div class="rows">${items.map(({ item, name }) => {
            const path = toPath("bar", "item", item.id);
            const about = [
              item.label ? catalog.name(item.ingredient_id) : "",
              item.status === "low" ? t("bar.low") : "",
              item.remaining_ml ? t("bar.left", { amount: amountText({ amount: fromMl(item.remaining_ml, unit), unit }) }) : "",
              several ? (data.bars.find((bar) => bar.id === item.bar_id)?.name ?? t("common.shared")) : "",
            ].filter(Boolean);
            return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
              ${itemPic(this.hass, catalog, item, IN_LIST)}
              <span class="what"><span>${name}</span>${about.length ? html`<span class="muted">${about.join(" · ")}</span>` : nothing}</span>
            </a>`;
          })}</div>`
        : nothing}
    `;
  }

  static styles = [SwizzleCard.styles, stateStyles, picStyles, rowStyles];
}

class FreezerCardEditor extends SwizzleCardEditor<FreezerConfig> {
  protected fields({ data }: Home) {
    const places = data.settings.locations;
    const usual = places.find((one) => one.id === freezerOf(places, undefined));
    return this.select("place", "card.freezer", [
      ["", usual ? usual.name : t("card.freezerOnly")],
      ...places.filter((one) => one !== usual).map((one): [string, string] => [one.id, one.name]),
      ...(usual ? [[NO_PLACE, t("card.freezerOnly")] as [string, string]] : []),
    ]);
  }
}

define("swizzle-freezer-card", FreezerCard);
define("swizzle-freezer-card-editor", FreezerCardEditor);
offer("swizzle-freezer-card", "card.freezerName", "card.freezerAbout");
