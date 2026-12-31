// The Tonight card (SPEC §7a): what can be made now, for the household or as the menu on a wall tablet.

import { html, nothing } from "lit";
import { listStyles, offer, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import { cut, on, type TonightConfig } from "./card-options.ts";
import { define } from "./define";
import { IN_LIST } from "./glass-view";
import { language, t } from "./i18n/index.ts";
import { ALL } from "./model";
import { follow, toPath } from "./nav";
import { picture } from "./photo";
import { listOf, type Drink } from "./recipes";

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
    const bar = this.at(home, choice);
    return { title: bar ? `${t("nav.tonight")} · ${bar}` : t("nav.tonight"), path: toPath("tonight") };
  }

  protected body(home: Home, choice: string) {
    const { book, ready } = home;
    const drinks = book.drinks.filter((drink) => !drink.hidden && !drink.off_menu && (ready.bottled({ drink_id: drink.id }, choice) || ["ready", "swap"].includes(ready.drink(drink, choice).match.state)));
    const { shown, more } = cut(drinks, this._config!.rows);
    const tiles = this._config!.view === "tiles";
    const served = on(this._config!.show_served) ? ready.served(choice).map(({ group, items }) => ({ group, items: items.filter((one) => !one.fetch && !one.off) })).filter((one) => one.items.length) : [];
    return html`
      ${shown.length
        ? html`<div class=${tiles ? "tiles" : "rows"}>${shown.map((drink) => this.drink(home, drink, choice, tiles))}</div>`
        : html`<p class="muted">${t("card.nothingReady")}</p>`}
      ${this.more(more, toPath("tonight"))}
      ${served.map(({ group, items }) => html`<h3>${t(`served.${group}`)}</h3>
        <p>${items.map((one, i) => html`${i ? ", " : ""}${one.name}`)}</p>`)}
    `;
  }

  private drink({ book, catalog, ready }: Home, drink: Drink, choice: string, tile: boolean) {
    const bottle = ready.bottled({ drink_id: drink.id }, choice);
    const found = ready.drink(drink, choice);
    const { version, bars } = bottle ?? found;
    const swaps = (bottle ? ready.batch(bottle.batch, bottle.bars[0].id)!.match : found.match).swaps;
    const path = toPath("drinks", "drink", drink.id);
    const where = choice === ALL && ready.used.length > 1 ? listOf(bars.map((bar) => bar.name)) : "";
    const about = version.lines.map((line) => catalog.inline(line.ingredient_id)).join(", ");
    return html`<a class=${tile ? "tile" : "row"} href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
      ${picture(this.hass, book.cover(drink, version), version.glass, tile ? 240 : IN_LIST)}
      <span class="what">
        <span>${drink.name}</span>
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
  protected fields() {
    return html`
      ${this.select("view", "card.view", [["", t("card.viewList")], ["tiles", t("card.viewTiles")]])}
      ${this.rows("rows")}
      ${this.check("show_served", "card.showServed")}
    `;
  }
}

define("swizzle-tonight-card", TonightCard);
define("swizzle-tonight-card-editor", TonightCardEditor);
offer("swizzle-tonight-card", "card.tonightName", "card.tonightAbout");
