// The Tonight card (SPEC §7a): what can be made now, for the household or as the menu on a wall tablet.

import { css, html, nothing } from "lit";
import { offer, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import { cut, on, type TonightConfig } from "./card-options.ts";
import { define } from "./define";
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
    const drinks = book.drinks.filter((drink) => !drink.hidden && ["ready", "swap"].includes(ready.drink(drink, choice).match.state));
    const { shown, more } = cut(drinks, this._config!.rows);
    const tiles = this._config!.view === "tiles";
    const served = on(this._config!.show_served) ? ready.served(choice).map(({ group, items }) => ({ group, items: items.filter((one) => !one.fetch) })).filter((one) => one.items.length) : [];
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
    const { version, bars, match } = ready.drink(drink, choice);
    const path = toPath("drinks", "drink", drink.id);
    const where = choice === ALL && ready.used.length > 1 ? listOf(bars.map((bar) => bar.name)) : "";
    const about = version.lines.map((line) => catalog.inline(line.ingredient_id)).join(", ");
    return html`<a class=${tile ? "tile" : "row"} href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
      ${picture(this.hass, book.cover(drink, version), version.glass, tile ? 240 : 48)}
      <span class="what">
        <span>${drink.name}</span>
        <span class="muted">${about.charAt(0).toLocaleUpperCase(language()) + about.slice(1)}</span>
        ${match.swaps.length ? html`<span class="muted">${t("swap.with", { list: ready.swaps(match.swaps) })}</span>` : nothing}
        ${where ? html`<span class="muted">${where}</span>` : nothing}
      </span>
    </a>`;
  }

  static styles = [
    SwizzleCard.styles,
    css`
      .tiles {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
        gap: 12px;
      }
      .tile {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 12px 8px;
        text-align: center;
        color: inherit;
        text-decoration: none;
        border: 1px solid var(--divider-color);
        border-radius: 12px;
      }
      .tile .what {
        width: 100%;
      }
      .tile .pic {
        width: 100%;
        text-align: center;
      }
      .tile swizzle-photo,
      .tile .glass {
        width: 100%;
        height: auto;
        aspect-ratio: 1;
      }
      .row .pic {
        min-width: 48px;
        text-align: center;
      }
      .row swizzle-photo {
        width: 48px;
        height: 48px;
      }
    `,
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
