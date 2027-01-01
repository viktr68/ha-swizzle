// The Want to make card (SPEC §7a, §7c): what is open on that list, and how ready it is.

import { html, nothing, type TemplateResult } from "lit";
import { offer, rowStyles, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import { cut, type FirstConfig } from "./card-options.ts";
import { define } from "./define";
import { drinkRow, stateStyles } from "./drink-parts";
import { t } from "./i18n/index.ts";
import { follow, toPath } from "./nav";

/** Where the list is. */
const LIST = toPath("drinks", "want");

class WantCard extends SwizzleCard<FirstConfig> {
  static getConfigElement = () => document.createElement("swizzle-want-card-editor");
  static getStubConfig = (): Partial<FirstConfig> => ({ rows: 5 });

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  protected heading(home: Home, choice: string) {
    return { title: [t("want.title"), this.at(home, choice)].filter(Boolean).join(" · "), path: LIST };
  }

  protected body(home: Home, choice: string): TemplateResult {
    const { book, data, ready } = home;
    const open = data.wants.filter((one) => !one.done_on).map((want) => {
      const drink = book.drink(want.drink_id);
      return { want, drink, can: !!drink && ["ready", "swap"].includes(ready.drink(drink, choice).match.state) };
    });
    const { shown, more } = cut([...open.filter((one) => one.can), ...open.filter((one) => !one.can)], this._config!.rows);
    if (!shown.length) return html`<p class="muted">${t("want.none")}</p>`;
    return html`<div class="rows">
        ${shown.map(({ want, drink }) =>
          drink
            ? drinkRow(this.app(home), drink, choice, { mark: false, why: want.note ?? "" })
            : html`<a class="row" href=${LIST} @click=${(ev: MouseEvent) => follow(ev, LIST)}><span class="what"><span>${want.text}</span>${want.note ? html`<span class="muted">${want.note}</span>` : nothing}</span></a>`,
        )}
      </div>
      ${this.more(more, LIST)}`;
  }

  static styles = [SwizzleCard.styles, stateStyles, rowStyles];
}

class WantCardEditor extends SwizzleCardEditor<FirstConfig> {
  protected fields() {
    return this.rows("rows");
  }
}

define("swizzle-want-card", WantCard);
define("swizzle-want-card-editor", WantCardEditor);
offer("swizzle-want-card", "card.wantName", "card.wantAbout");
