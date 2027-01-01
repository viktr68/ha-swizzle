// Every ingredient, the built-in ones and the household's own (SPEC §7), in the tree or by search. A page below Bar.

import { LitElement, css, html, nothing } from "lit";
import type { RawIngredient } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { IN_LIST } from "./glass-view";
import { t, type Key } from "./i18n/index.ts";
import "./ingredient-form";
import { ingredientPic, picStyles } from "./ingredient-pic";
import { atHome, fold, type Ingredient } from "./model";
import { follow, ingredientPath, openPage } from "./nav";
import { shared } from "./styles";

const WHICH = ["all", "home", "homemade", "own"] as const;
type Which = (typeof WHICH)[number];

/** Kept with this page in the browser's history, so the list is as it was after looking at one of them. */
interface Kept {
  typed?: string;
  which?: Which;
  open?: string[];
  scrolled?: number;
}

class IngredientsView extends LitElement {
  static properties = { app: { attribute: false }, only: { attribute: false }, _typed: { state: true }, _which: { state: true }, _adding: { state: true } };
  app!: App;
  /** What the address narrows it to. */
  only: Which = "all";
  _typed = "";
  _which?: Which;
  /** The form for one of the user's own is open. */
  _adding = false;
  private _open = new Set<string>();

  connectedCallback() {
    super.connectedCallback();
    const { typed, which, open } = (history.state ?? {}) as Kept;
    this._typed = typed ?? "";
    this._which = which;
    this._open = new Set(open);
  }

  protected firstUpdated() {
    const { scrolled } = (history.state ?? {}) as Kept;
    // After the panel has put the new page at its top.
    if (scrolled) void this.updateComplete.then(() => requestAnimationFrame(() => window.scrollTo(0, scrolled)));
  }

  private keep(kept: Kept) {
    history.replaceState({ ...history.state, ...kept }, "");
  }

  render() {
    const { catalog, canEdit, data } = this.app;
    const typed = this._typed.trim();
    const which = this._which ?? this.only;
    const home = atHome(data, catalog);
    const fits = (one: Ingredient) => which === "all" || (which === "own" ? !one.builtin : which === "homemade" ? !!one.homemade : home.has(one.id));
    return html`
      <div class="card">
        <h2>${t("ingredients.title")}</h2>
        <input type="search" autocomplete="off" aria-label=${t("add.search")} placeholder=${t("add.search")} .value=${this._typed} @input=${this.type} />
        <div class="choices" role="group" aria-label=${t("ingredients.which")}>
          ${WHICH.map((one) => html`<button aria-pressed=${one === which} @click=${() => this.narrow(one)}>${t(`ingredients.${one}`)}</button>`)}
        </div>
      </div>
      ${typed ? this.found(typed, which, fits, home) : this.tree(which, fits, home)}
      ${!canEdit
        ? nothing
        : this._adding
          ? html`<div class="card"><swizzle-ingredient-form .app=${this.app} .name=${typed} @saved=${this.added} @cancelled=${() => (this._adding = false)}></swizzle-ingredient-form></div>`
          : typed && catalog.search(typed).some(({ one, alias }) => fold(alias ?? one.name) === fold(typed))
            ? nothing
            : html`<button class="own" @click=${this.add}><ha-icon icon="mdi:plus"></ha-icon>${typed ? t("add.own", { name: typed }) : t("ingredients.addOwn")}</button>`}
    `;
  }

  private type = (ev: Event) => {
    this._typed = (ev.target as HTMLInputElement).value;
    this._adding = false;
    this.keep({ typed: this._typed });
  };

  private narrow(which: Which) {
    this._which = which;
    this.keep({ which });
  }

  private found(typed: string, which: Which, fits: (one: Ingredient) => boolean, home: Set<string>) {
    const { catalog } = this.app;
    const found = catalog.search(typed).filter(({ one }) => fits(one));
    return found.length
      ? html`<div class="card list">${found.map(({ one, alias }) => this.row(one, 0, which, [...catalog.above(one.id), ...(alias ? [one.name] : [])].join(" › "), home, alias))}</div>`
      : html`<p class="muted none">${t("add.noMatch")}</p>`;
  }

  private tree(which: Which, fits: (one: Ingredient) => boolean, home: Set<string>) {
    const { catalog } = this.app;
    const groups = catalog.kinds
      .map((kind) => {
        const some = catalog.tree(kind).filter(({ one }) => fits(one));
        const shown = new Set(some.map(({ one }) => one.id));
        // What stands above it may be left out: then it moves in, and says what it is a kind of.
        return { kind, some: some.map(({ one }) => {
          const above = catalog.line(one.id).slice(1);
          const depth = above.filter((up) => shown.has(up.id)).length;
          return { one, depth, about: depth < above.length ? catalog.above(one.id).join(" › ") : "" };
        }) };
      })
      .filter(({ some }) => some.length);
    if (!groups.length) return html`<div class="card"><p class="muted">${t(which === "own" ? "ingredients.ownNone" : "ingredients.homeNone")}</p></div>`;
    const rows = (some: (typeof groups)[number]["some"]) => some.map(({ one, depth, about }) => this.row(one, depth, which, about, home));
    return which === "all"
      ? groups.map(
          ({ kind, some }) => html`<details class="card list" ?open=${this._open.has(kind)} @toggle=${(ev: Event) => this.toggled(kind, (ev.target as HTMLDetailsElement).open)}>
            <summary>${t(`kind.${kind}` as Key)}</summary>
            ${rows(some)}
          </details>`,
        )
      : groups.map(({ kind, some }) => html`<section class="card list"><h3>${t(`kind.${kind}` as Key)}</h3>${rows(some)}</section>`);
  }

  private toggled(kind: string, open: boolean) {
    if (open === this._open.has(kind)) return;
    if (open) this._open.add(kind);
    else this._open.delete(kind);
    this.keep({ open: [...this._open] });
  }

  private row(one: Ingredient, depth: number, which: Which, above: string, home: Set<string>, alias?: string) {
    const { catalog, hass } = this.app;
    const path = ingredientPath(one.id);
    const about = [above, one.staple ? t("add.staple") : "", one.builtin ? "" : t("ingredients.yours")].filter(Boolean).join(" · ");
    const go = (ev: MouseEvent) => {
      this.keep({ scrolled: window.scrollY });
      follow(ev, path);
    };
    return html`<a class="row" href=${path} style=${`padding-inline-start: ${12 + Math.min(depth, 3) * 20}px`} @click=${go}>
      ${ingredientPic(hass, catalog, one.id, IN_LIST)}
      <span class="what"><span>${alias ?? one.name}</span>${about ? html`<span class="muted">${about}</span>` : nothing}</span>
      ${home.has(one.id) && which !== "home" ? html`<ha-icon class="there" icon="mdi:check" title=${t("ingredients.home")}></ha-icon><span class="sr">${t("ingredients.home")}</span>` : nothing}
    </a>`;
  }

  private add = () => {
    this._adding = true;
    void this.updateComplete.then(() => this.renderRoot.querySelector("swizzle-ingredient-form")?.scrollIntoView({ block: "nearest" }));
  };

  private added = (ev: CustomEvent<RawIngredient>) => {
    const { id, name } = ev.detail;
    this._adding = false;
    this.keep({ scrolled: window.scrollY });
    this.app.say(t("add.added", { name }));
    openPage(ingredientPath(id));
  };

  static styles = [
    shared,
    picStyles,
    css`
      h2 {
        margin-bottom: 12px;
      }
      .choices {
        margin-top: 12px;
      }
      p {
        margin: 0;
      }
      h3 {
        margin: 0;
        padding: 12px 16px 4px;
        font-size: 14px;
        font-weight: 500;
        color: var(--secondary-text-color);
      }
      .list {
        padding: 0;
        overflow: hidden;
      }
      summary {
        padding: 0 16px;
        line-height: 48px;
        font-weight: 500;
        cursor: pointer;
      }
      summary:focus-visible,
      .row:focus-visible {
        outline-offset: -2px;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 12px;
        box-sizing: border-box;
        min-height: 48px;
        padding: 4px 16px 4px 12px;
        color: inherit;
        text-decoration: none;
      }
      .row + .row,
      summary + .row {
        border-top: 1px solid var(--divider-color);
      }
      .what {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        overflow-wrap: anywhere;
      }
      .what .muted {
        font-size: 13px;
      }
      .there {
        flex: none;
        --mdc-icon-size: 20px;
        color: var(--success-color, #2e7d32);
      }
      .sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
      .none {
        margin: 0 4px 12px;
      }
      .own {
        margin-bottom: 12px;
      }
    `,
  ];
}
define("swizzle-ingredients-view", IngredientsView);
