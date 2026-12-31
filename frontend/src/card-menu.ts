// The A menu card (SPEC §7a): one saved menu, as guests see it. What can't be made now is dimmed and says so, but
// not what is missing.

import { css, html, nothing } from "lit";
import { listStyles, offer, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import { cut, on, type MenuConfig } from "./card-options.ts";
import { define } from "./define";
import { IN_LIST } from "./glass-view";
import { language, t } from "./i18n/index.ts";
import { menuBar } from "./menu-bar.ts";
import { aboutOf, groupName, guestGroups, type OnMenu } from "./menus";
import { ALL, inUse } from "./model";
import { follow, toPath } from "./nav";
import { picture } from "./photo";
import { listOf } from "./recipes";

class MenuCard extends SwizzleCard<MenuConfig> {
  static getConfigElement = () => document.createElement("swizzle-menu-card-editor");
  static getStubConfig = (): Partial<MenuConfig> => ({});

  getCardSize() {
    return 6;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 4, rows: "auto" };
  }

  private menu({ data }: Home) {
    return data.menus.find((menu) => menu.id === this._config!.menu);
  }

  protected heading(home: Home, choice: string) {
    const menu = this.menu(home);
    const bar = this.at(home, choice);
    if (!menu) return { title: t("card.menuName"), path: toPath("menus") };
    return { title: bar ? `${menu.name} · ${bar}` : menu.name, path: toPath("menus", "menu", menu.id) };
  }

  protected body(home: Home, choice: string) {
    const menu = this.menu(home);
    if (!menu) return html`<p class="muted">${t(this._config!.menu ? "card.menuGone" : "card.menuPick")}</p>`;
    const groups = guestGroups(home, menu, choice);
    if (!groups.length) return html`<p class="muted">${t(menu.entries.length ? "card.menuEmpty" : "menus.empty")}</p>`;
    const { shown, more } = cut(groups.flatMap(({ things }) => things), this._config!.rows);
    const tiles = this._config!.view === "tiles";
    return html`
      ${groups.map(({ group, things }) => {
        const some = things.filter((one) => shown.includes(one));
        if (!some.length) return nothing;
        return html`${groups.length > 1 ? html`<h3>${groupName(group)}</h3>` : nothing}
          <div class=${tiles ? "tiles" : "rows"}>${some.map((one) => this.thing(home, one, choice, tiles))}</div>`;
      })}
      ${this.more(more, toPath("menus", "menu", menu.id))}
    `;
  }

  private thing({ catalog, ready }: Home, one: OnMenu, choice: string, tile: boolean) {
    const about = on(this._config!.show_ingredients) ? aboutOf(one, catalog) : "";
    const several = choice === ALL && ready.used.length > 1;
    const where = !one.can || !several ? "" : (one.bottle ?? one.found) ? listOf((one.bottle ?? one.found)!.bars.map((bar) => bar.name)) : (ready.used.find((bar) => bar.id === one.item?.bar_id)?.name ?? "");
    const path = one.drink ? toPath("drinks", "drink", one.drink.id) : one.item ? toPath("bar", "item", one.item.id) : "";
    const kind = `${tile ? "tile" : "row"}${one.can ? "" : " out"}`;
    const inside = html`${picture(this.hass, one.photo, one.glass, tile ? 240 : IN_LIST)}
      <span class="what">
        <span>${one.name}</span>
        ${about ? html`<span class="muted">${about.charAt(0).toLocaleUpperCase(language()) + about.slice(1)}</span>` : nothing}
        ${one.can ? nothing : html`<span class="muted now">${t("guest.unavailable")}</span>`}
        ${where ? html`<span class="muted">${where}</span>` : nothing}
      </span>`;
    return path ? html`<a class=${kind} href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${inside}</a>` : html`<div class=${kind}>${inside}</div>`;
  }

  static styles = [
    SwizzleCard.styles,
    listStyles,
    css`
      .out {
        color: var(--secondary-text-color);
      }
      .out .pic {
        opacity: 0.5;
      }
      .now {
        font-style: italic;
      }
    `,
  ];
}

class MenuCardEditor extends SwizzleCardEditor<MenuConfig> {
  /** The card's bar goes along with its menu's, unless it has one of its own. */
  protected change(key: keyof MenuConfig & string, value: unknown) {
    if (key === "menu") {
      const { data } = this.home!;
      const barOf = (id: unknown) => menuBar(data.menus.find((menu) => menu.id === id), inUse(data));
      const { bar, ...rest } = this._config!;
      const next = bar === barOf(rest.menu) ? barOf(value) : bar;
      this._config = { ...rest, ...(next && { bar: next }) };
    }
    super.change(key, value);
  }

  protected fields({ data }: Home) {
    return html`
      ${this.select("menu", "card.menu", [["", t("card.menuNone")], ...data.menus.map((one): [string, string] => [one.id, one.name])])}
      ${this.select("view", "card.view", [["", t("card.viewList")], ["tiles", t("card.viewTiles")]])}
      ${this.rows("rows")}
      ${this.check("show_ingredients", "card.showIngredients")}
    `;
  }
}

define("swizzle-menu-card", MenuCard);
define("swizzle-menu-card-editor", MenuCardEditor);
offer("swizzle-menu-card", "card.menuName", "card.menuAbout");
