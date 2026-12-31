// The evening card (SPEC §7a): the evening that is on, what guests asked for, and what was made last. The one card that
// changes something: an order is settled here as on Tonight.

import { css, html, nothing } from "lit";
import type { App } from "./app";
import { offer, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import { atBar, cut, on, type EveningConfig } from "./card-options.ts";
import { define } from "./define";
import { eveningPath, eveningRow, planRow } from "./evening-parts";
import { errorText, t } from "./i18n/index.ts";
import { Log } from "./log";
import { eveningBar, eveningMenu, eveningName, eveningsOf, eveningTime, isOn, poursOf } from "./menus";
import { ALL } from "./model";
import { toPath } from "./nav";
import { orderRow, orderStyles } from "./order-parts";
import { comingPlans, plansOf } from "./plans.ts";
import { pourRow } from "./pour-parts";

const LAST = 3;

class EveningCard extends SwizzleCard<EveningConfig> {
  static getConfigElement = () => document.createElement("swizzle-evening-card-editor");
  static getStubConfig = (): Partial<EveningConfig> => ({});
  protected showsOrders = true;
  private _app?: App;

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  /** What the rows shared with the panel ask for. */
  private app(home: Home): App {
    if (this._app?.data === home.data && this._app.catalog === home.catalog) return this._app;
    const card = this;
    return (this._app = {
      ...home,
      get hass() {
        return card.hass;
      },
      log: new Log(home.data, home.catalog, home.book),
      canEdit: !home.data.access.read_only,
      run: async (change) => {
        try {
          const result = await change;
          await this.refresh();
          return result;
        } catch (err) {
          this.say(errorText(err));
          void this.refresh();
          return undefined;
        }
      },
      say: (text, undo) => this.say(text, undo),
    });
  }

  /** Home Assistant's own line at the bottom of the screen: a card has none. */
  private say(message: string, undo?: () => void) {
    const detail = { message, ...(undo && { action: { text: t("common.undo"), action: undo }, duration: 8000 }) };
    this.dispatchEvent(new CustomEvent("hass-notification", { detail, bubbles: true, composed: true }));
  }

  private now({ data }: Home, choice: string) {
    return atBar(data, choice, eveningsOf(data).filter((one) => isOn(one)));
  }

  protected heading(home: Home, choice: string) {
    const evenings = this.now(home, choice);
    const name = evenings.length === 1 ? eveningName(evenings[0]) : t("card.eveningTitle");
    return { title: [name, this.at(home, choice)].filter(Boolean).join(" · "), path: evenings.length === 1 ? eveningPath(evenings[0].id) : toPath("menus") };
  }

  protected body(home: Home, choice: string) {
    const app = this.app(home);
    const { data, log } = app;
    const evenings = this.now(home, choice);
    const [evening] = evenings;
    const orders = on(this._config!.show_orders) && app.canEdit ? atBar(data, choice, this.orders) : [];
    const plan = evenings.length ? undefined : comingPlans(atBar(data, choice, plansOf(data)))[0];
    const pours = evenings.length === 1 ? poursOf(evening, log.pours).reverse() : [];
    const { shown, more } = cut(on(this._config!.show_made) ? pours : [], LAST);
    const about = evening && [eveningTime(evening), choice === ALL && data.bars.length > 1 ? eveningBar(evening, data) : "", eveningMenu(evening, data)?.name ?? evening.gone?.menu, pours.length ? t("evening.count", { count: pours.length }) : ""];
    return html`
      ${evenings.length > 1 ? evenings.map((one) => eveningRow(app, one)) : evening ? html`<p class="muted">${about.filter(Boolean).join(" · ")}</p>` : nothing}
      ${orders.length ? html`<h3>${t("orders.title")} · ${orders.length}</h3>${orders.map((order) => orderRow(app, order, choice === ALL))}` : nothing}
      ${shown.length ? html`<h3>${t("card.madeLast")}</h3>${shown.map((pour) => pourRow(app, pour))}${this.more(more, eveningPath(evening.id))}` : nothing}
      ${plan ? html`<h3>${t("plan.title")}</h3>${planRow(app, plan)}` : nothing}
      ${evening || plan || orders.length ? nothing : html`<p class="muted">${t("card.eveningNone")}</p>`}
    `;
  }

  static styles = [
    SwizzleCard.styles,
    orderStyles,
    css`
      .settle {
        padding: 0 0 12px;
      }
      .order .row > .pic,
      .row > .pic {
        width: 56px;
      }
      .row swizzle-photo {
        width: 56px;
        height: 56px;
      }
      button {
        min-height: 44px;
        padding: 0 16px;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        border: 1px solid var(--divider-color);
        border-radius: 22px;
        background: none;
        color: var(--primary-color);
        cursor: pointer;
      }
      button.primary {
        background: var(--primary-color);
        border-color: var(--primary-color);
        color: var(--text-primary-color);
      }
      button:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 2px;
      }
    `,
  ];
}

class EveningCardEditor extends SwizzleCardEditor<EveningConfig> {
  protected fields() {
    return html`${this.check("show_orders", "card.showOrders")}
      <p class="hint names">${t("card.showOrdersHint")}</p>
      ${this.check("show_made", "card.showMade")}`;
  }

  static styles = [
    SwizzleCardEditor.styles,
    css`
      .names {
        margin: 0 0 12px 30px;
      }
    `,
  ];
}

define("swizzle-evening-card", EveningCard);
define("swizzle-evening-card-editor", EveningCardEditor);
offer("swizzle-evening-card", "card.eveningName", "card.eveningAbout");
