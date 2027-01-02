// The Tonight card (SPEC §7a): what can be made now, for the household or as the menu on a wall tablet.

import { html, nothing } from "lit";
import { drinksFor, listStyles, offer, SwizzleCard, SwizzleCardEditor, type Home, type OnCard } from "./card-base";
import { cut, filterOf, on, type TonightConfig } from "./card-options.ts";
import { define } from "./define";
import { IN_LIST } from "./glass-view";
import { language, t, type Key } from "./i18n/index.ts";
import { ALL } from "./model";
import { follow, toPath } from "./nav";
import { picture } from "./photo";
import { listOf } from "./recipes";

class TonightCard extends SwizzleCard<TonightConfig> {
  static getConfigElement = () => document.createElement("swizzle-tonight-card-editor");
  static getStubConfig = (): Partial<TonightConfig> => ({});

  getCardSize() {
    return 6;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 4, rows: "auto" };
  }

  protected heading(home: Home, choice: string) {
    const { occasion, family, favourite } = this.filter(home);
    // Not the collection: guests aren't told of those.
    const only = [occasion && t(`occasion.${occasion}` as Key), family && t("family.non_alcoholic"), favourite && t("drinks.favourites")];
    return { title: [t("nav.tonight"), this.at(home, choice), ...only].filter(Boolean).join(" · "), path: toPath("tonight") };
  }

  private filter({ book }: Home) {
    return filterOf(this._config!, book.lists.occasions);
  }

  protected body(home: Home, choice: string) {
    const drinks = drinksFor(home, this._config!, choice, true)?.filter((one) => one.can);
    if (!drinks) return html`<p class="muted">${t("card.collectionGone")}</p>`;
    const { shown, more } = cut(drinks, this._config!.rows);
    const tiles = this._config!.view === "tiles";
    const filters = Object.keys(this.filter(home));
    // The filters are about drinks; without alcohol, a soda fits too.
    const fits = (group: string) => !filters.length || (group === "soft" && filters.join() === "family");
    const served = on(this._config!.show_served) ? home.ready.served(choice).map(({ group, items }) => ({ group, items: items.filter((one) => fits(group) && !one.fetch && !one.off) })).filter((one) => one.items.length) : [];
    return html`
      ${shown.length
        ? html`<div class=${tiles ? "tiles" : "rows"}>${shown.map((one) => this.drink(home, one, choice, tiles))}</div>`
        : html`<p class="muted">${t(filters.length ? "tonight.noMatch" : "card.nothingReady")}</p>`}
      ${this.more(more, toPath("tonight"))}
      ${served.map(({ group, items }) => html`<h3>${t(`served.${group}`)}</h3>
        <p>${items.map((one, i) => html`${i ? ", " : ""}${one.name}`)}</p>`)}
    `;
  }

  private drink({ book, catalog, ready }: Home, { drink, version, only, match: { swaps }, bars }: OnCard, choice: string, tile: boolean) {
    const path = toPath("drinks", "drink", drink.id, version.id);
    const where = choice === ALL && ready.used.length > 1 ? listOf(bars.map((bar) => bar.name)) : "";
    const about = version.lines.map((line) => catalog.inline(line.ingredient_id)).join(", ");
    return html`<a class=${tile ? "tile" : "row"} href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
      ${picture(this.hass, book.cover(drink, version), version.glass, tile ? 240 : IN_LIST)}
      <span class="what">
        <span>${only && only !== drink.house ? ready.versionName(only) : drink.name}</span>
        <span class="muted">${about.charAt(0).toLocaleUpperCase(language()) + about.slice(1)}</span>
        ${swaps.length ? html`<span class="muted">${t("swap.with", { list: ready.swaps(swaps) })}</span>` : nothing}
        ${where ? html`<span class="muted">${where}</span>` : nothing}
      </span>
    </a>`;
  }

  static styles = [
    SwizzleCard.styles,
    listStyles,
  ];
}

class TonightCardEditor extends SwizzleCardEditor<TonightConfig> {
  protected fields(home: Home) {
    return html`
      ${this.filters(home)}
      ${this.select("view", "card.view", [["", t("card.viewList")], ["tiles", t("card.viewTiles")]])}
      ${this.rows("rows")}
      ${this.check("show_served", "card.showServed")}
    `;
  }
}

define("swizzle-tonight-card", TonightCard);
define("swizzle-tonight-card-editor", TonightCardEditor);
offer("swizzle-tonight-card", "card.tonightName", "card.tonightAbout");
