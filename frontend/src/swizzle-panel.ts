// The Swizzle sidebar panel: loads the data, keeps it current, and shows the tab in the address.

import "./i18n/panel.ts";
import { LitElement, html, css, nothing } from "lit";
import "./add-view";
import { api, type Builtin, type Hass, type Order, type SwizzleData } from "./api";
import type { App, NextStep } from "./app";
import "./bar-view";
import "./batch-form";
import "./batch-view";
import "./blind-form";
import "./blind-view";
import "./card-view";
import "./collection-form";
import "./collection-view";
import "./collections-view";
import { define } from "./define";
import { errorText, language, setLanguage, t } from "./i18n/index.ts";
import "./drink-view";
import "./drinks-view";
import "./evening-form";
import "./evening-view";
import "./guest-view";
import "./howto-view";
import "./ingredient-view";
import "./ingredients-view";
import "./item-view";
import "./labels-view";
import { Log } from "./log";
import "./log-view";
import "./make-view";
import "./menu-form";
import "./menu-view";
import "./menus-view";
import { Catalog } from "./model";
import { fromPath, isModified, leavePage, navigate, pageOf, TABS, toPath, type Tab } from "./nav";
import "./plan-form";
import "./plan-view";
import "./pour-view";
import "./print-view";
import { Readiness } from "./readiness";
import { isForm } from "./recipe-form";
import { Cookbook } from "./recipes";
import "./settings-view";
import "./shopping-view";
import "./stats-view";
import { shared } from "./styles";
import "./tonight-view";
import "./want-view";
import "./year-view";

interface PanelRoute {
  prefix: string;
  path: string;
}

/** How long a line at the bottom of the screen stays. */
const TOAST_MS = 6000;

interface Toast {
  text: string;
  undo?: () => void;
  next?: NextStep;
  error?: boolean;
}

class SwizzlePanel extends LitElement {
  static properties = {
    hass: { attribute: false },
    narrow: { type: Boolean },
    route: { attribute: false },
    _data: { state: true },
    _orders: { state: true },
    _error: { state: true },
    _toast: { state: true },
  };
  hass!: Hass;
  narrow = false;
  route?: PanelRoute;
  _data?: SwizzleData;
  /** What guests asked for (SPEC §7b). Apart from the data: it comes on its own, and only the queue is drawn from it. */
  _orders: Order[] = [];
  _error = "";
  _toast?: Toast;

  private _builtin?: Builtin;
  private _app?: App;
  private _appLanguage = "";
  private _started = false;
  private _shown?: Tab;
  private _shownPage = "";
  /** A load on its way, and whether something changed since it left. */
  private _loading?: Promise<void>;
  private _again = false;
  private _asked = 0;
  private _unsubscribe?: Promise<() => void>;
  private _timer?: ReturnType<typeof setTimeout>;

  protected scheduleUpdate(): void | Promise<unknown> {
    // Draw once the user's language is here.
    const wait = setLanguage(this.hass);
    return wait ? wait.then(() => super.scheduleUpdate()) : super.scheduleUpdate();
  }

  protected updated() {
    if (this.hass && !this._started) {
      this._started = true;
      void this.load();
      this.follow();
    }
    // Another tab or a page below it starts at the top. Back to the tab itself is left to the browser,
    // which returns to where the list was.
    const page = pageOf(this.route?.path ?? "").join("/");
    if (this._shown && (this._shown !== this.current || (page && page !== this._shownPage))) window.scrollTo(0, 0);
    this._shownPage = page;
    // On a phone the tab bar scrolls: keep the current tab in view.
    if (this._shown !== this.current) {
      this._shown = this.current;
      this.renderRoot.querySelector('nav a[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
    }
  }

  connectedCallback() {
    super.connectedCallback();
    if (this._started) {
      // Back on the page after a while elsewhere in Home Assistant.
      void this.load();
      this.follow();
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.hass?.connection?.removeEventListener("ready", this.load);
    void this._unsubscribe?.then((stop) => stop()).catch(() => undefined);
    this._unsubscribe = undefined;
  }

  /** Changes made on another device show here too, and what was missed while disconnected. */
  private follow() {
    const connection = this.hass.connection;
    if (!connection || this._unsubscribe) return;
    connection.addEventListener("ready", this.load);
    this._unsubscribe = connection.subscribeMessage<{ orders?: boolean }>((event) => void (event?.orders ? this.loadOrders() : this.load()), { type: "swizzle/subscribe" });
    this._unsubscribe.catch(() => (this._unsubscribe = undefined));
  }

  /** Get everything again. Asked for while one is on its way, it goes once more after it. */
  private load = (): Promise<void> => {
    if (this._loading) {
      this._again = true;
      return this._loading;
    }
    this._loading = (async () => {
      do {
        this._again = false;
        try {
          this._builtin ??= await api.builtin(this.hass);
          this._data = await api.data(this.hass);
          void this.loadOrders();
          this._error = "";
        } catch (err) {
          this._error = errorText(err);
        }
      } while (this._again);
      this._loading = undefined;
    })();
    return this._loading;
  };

  private async loadOrders() {
    if (!this._data || this._data.access.read_only) return void (this._orders = []);
    const asked = ++this._asked;
    try {
      const orders = await api.orders(this.hass);
      // Two on their way at once: the later one knows more.
      if (asked === this._asked) this._orders = orders;
    } catch {
      // No contact: the data says so.
    }
  }

  private run = async <T>(change: Promise<T>, refused?: (key: string) => boolean): Promise<T | undefined> => {
    try {
      const result = await change;
      await this.load();
      return result;
    } catch (err) {
      const key = (err as { translation_key?: string } | undefined)?.translation_key;
      if (!key || !refused?.(key)) this.toast({ text: errorText(err), error: true });
      void this.load();
      return undefined;
    }
  };

  private toast(toast: Toast) {
    clearTimeout(this._timer);
    this._toast = toast;
    this._timer = setTimeout(() => (this._toast = undefined), TOAST_MS);
  }

  /**
   * What the screens get. Home Assistant hands the panel a new `hass` with every state change in the
   * house; the screens are drawn again only when Swizzle's own data or the language is another.
   */
  private get app(): App {
    if (this._app?.data === this._data && this._appLanguage === language()) return this._app!;
    const panel = this;
    this._appLanguage = language();
    const catalog = new Catalog(this._builtin!, this._data!.ingredients, this._data!.ingredient_overrides);
    const book = new Cookbook(this._builtin!, this._data!, catalog);
    return (this._app = {
      get hass() {
        return panel.hass;
      },
      data: this._data!,
      catalog,
      book,
      ready: new Readiness(this._data!, catalog, book),
      log: new Log(this._data!, catalog, book),
      canEdit: !this._data!.access.read_only,
      run: this.run,
      say: (text, undo, next) => this.toast({ text, undo, next }),
    });
  }

  private get current(): Tab {
    return fromPath(this.route?.path ?? "");
  }

  private open(ev: MouseEvent, tab: Tab) {
    // A click with a modifier opens the link in a new tab or window, as anywhere else.
    if (isModified(ev)) return;
    ev.preventDefault();
    navigate(tab);
  }

  render() {
    const current = this.current;
    const page = pageOf(this.route?.path ?? "");
    return html`
      <header>
        ${page.length
          ? html`<button class="back" aria-label=${t("common.back")} @click=${() => leavePage(current)}><ha-icon icon="mdi:arrow-left"></ha-icon></button>`
          : html`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>`}
        <h1>Swizzle</h1>
      </header>
      <nav aria-label=${t("nav.label")}>
        ${TABS.map(
          (tab) => html`<a href=${toPath(tab)} aria-current=${tab === current ? "page" : nothing} @click=${(ev: MouseEvent) => this.open(ev, tab)}>${t(`nav.${tab}`)}${tab === "tonight" && this._orders.length ? html`<span class="count" aria-label=${t("orders.count", { count: this._orders.length })}>${this._orders.length}</span>` : nothing}</a>`,
        )}
      </nav>
      <main>
        ${this._error
          ? html`<div class="error-box" role="alert">${this._error}</div>`
          : this._data
            ? html`${this.app.canEdit ? nothing : html`<p class="looking muted"><ha-icon icon="mdi:eye-outline"></ha-icon><span>${t("access.looking")}</span></p>`}${this.renderTab(current, page)}`
            : html`<p class="muted">${t("common.loading")}</p>`}
      </main>
      <div class="toast-place" role="status">
        ${this._toast
          ? html`<div class="toast ${this._toast.error ? "bad" : ""}">
              <span>${this._toast.text}</span>
              ${this._toast.next ? html`<button @click=${this.next}>${this._toast.next.text}</button>` : nothing}
              ${this._toast.undo ? html`<button @click=${this.undo}>${t("common.undo")}</button>` : nothing}
            </div>`
          : nothing}
      </div>
    `;
  }

  private undo() {
    const undo = this._toast?.undo;
    this._toast = undefined;
    undo?.();
  }

  private next() {
    const next = this._toast?.next;
    this._toast = undefined;
    next?.run();
  }

  private renderTab(tab: Tab, [page, id, at, more]: string[]) {
    if (tab === "tonight") return html`<swizzle-tonight-view .app=${this.app} .at=${page === "at" ? (id ?? "") : ""} .orders=${this._orders}></swizzle-tonight-view>`;
    if (tab === "shopping") return html`<swizzle-shopping-view .app=${this.app}></swizzle-shopping-view>`;
    if (tab === "bar") {
      const app = this.app;
      if (page === "add" && app.canEdit) return html`<swizzle-add-view .app=${app}></swizzle-add-view>`;
      if (page === "new" && app.canEdit) return html`<swizzle-item-view .app=${app} .itemId=${""} .newId=${id ?? ""} .at=${at ?? ""}></swizzle-item-view>`;
      if (page === "item") return html`<swizzle-item-view .app=${app} .itemId=${id ?? ""} .newId=${""} .at=${""}></swizzle-item-view>`;
      if (page === "ingredients") return html`<swizzle-ingredients-view .app=${app} .only=${id === "own" ? "own" : "all"}></swizzle-ingredients-view>`;
      if (page === "ingredient") return html`<swizzle-ingredient-view .app=${app} .ingredientId=${id ?? ""}></swizzle-ingredient-view>`;
      return html`<swizzle-bar-view .app=${app} .place=${page === "place" ? (id ?? "") : ""}></swizzle-bar-view>`;
    }
    if (tab === "drinks") {
      const app = this.app;
      if (page === "drink") return html`<swizzle-drink-view .app=${app} .drinkId=${id ?? ""} .versionId=${at ?? ""}></swizzle-drink-view>`;
      if (page === "collections") return html`<swizzle-collections-view .app=${app}></swizzle-collections-view>`;
      if (page === "collection") return html`<swizzle-collection-view .app=${app} .collectionId=${id ?? ""}></swizzle-collection-view>`;
      if (page === "collection-edit" && app.canEdit) return html`<swizzle-collection-form .app=${app} .collectionId=${id ?? ""} .first=${at ?? ""}></swizzle-collection-form>`;
      if (page === "howto") return html`<swizzle-howto-view .howto=${id ?? ""}></swizzle-howto-view>`;
      if (page === "want") return html`<swizzle-want-view .app=${app}></swizzle-want-view>`;
      if (page === "make") return html`<swizzle-make-view .app=${app} .versionId=${id ?? ""} .orderId=${at ?? ""}></swizzle-make-view>`;
      if (page === "mix" && app.canEdit) return html`<swizzle-batch-form .app=${app} .versionId=${id ?? ""} .drinks=${at ?? ""} .barId=${more ?? ""}></swizzle-batch-form>`;
      if (page === "batch") return html`<swizzle-batch-view .app=${app} .batchId=${id ?? ""} .orderId=${at ?? ""}></swizzle-batch-view>`;
      if (page === "card") return html`<swizzle-card-view .app=${app} .versionId=${id ?? ""}></swizzle-card-view>`;
      if (isForm(page) && app.canEdit) return html`<swizzle-recipe-form .app=${app} .mode=${page} .recordId=${id ?? ""}></swizzle-recipe-form>`;
      return html`<swizzle-drinks-view .app=${app}></swizzle-drinks-view>`;
    }
    if (tab === "log") {
      const app = this.app;
      if (page === "pour") return html`<swizzle-pour-view .app=${app} .pourId=${id ?? ""}></swizzle-pour-view>`;
      if (page === "change") return html`<swizzle-recipe-form .app=${app} .mode=${page} .recordId=${id ?? ""}></swizzle-recipe-form>`;
      if (page === "stats") return html`<swizzle-stats-view .app=${app}></swizzle-stats-view>`;
      if (page === "year") return html`<swizzle-year-view .app=${app} .year=${id ?? ""}></swizzle-year-view>`;
      return html`<swizzle-log-view .app=${app}></swizzle-log-view>`;
    }
    if (tab === "settings" && page === "labels") return html`<swizzle-labels-view .app=${this.app} .target=${id && at ? `${id}/${at}` : ""}></swizzle-labels-view>`;
    if (tab === "settings") return html`<swizzle-settings-view .app=${this.app}></swizzle-settings-view>`;
    const app = this.app;
    if (page === "menu") return html`<swizzle-menu-view .app=${app} .menuId=${id ?? ""}></swizzle-menu-view>`;
    if (page === "print") return html`<swizzle-print-view .app=${app} .menuId=${id ?? ""}></swizzle-print-view>`;
    if (page === "plan") return html`<swizzle-plan-view .app=${app} .planId=${id ?? ""}></swizzle-plan-view>`;
    if (page === "plan-edit" && app.canEdit) return html`<swizzle-plan-form .app=${app} .planId=${id ?? ""} .from=${at ?? ""}></swizzle-plan-form>`;
    if (page === "evening") return html`<swizzle-evening-view .app=${app} .eveningId=${id ?? ""}></swizzle-evening-view>`;
    if (page === "edit" && app.canEdit) return html`<swizzle-menu-form .app=${app} .menuId=${id ?? ""} .from=${at ?? ""}></swizzle-menu-form>`;
    if (page === "evening-edit" && app.canEdit) return html`<swizzle-evening-form .app=${app} .eveningId=${id ?? ""}></swizzle-evening-form>`;
    if (page === "blind" && id === "new" && app.canEdit) return html`<swizzle-blind-form .app=${app}></swizzle-blind-form>`;
    if (page === "blind") return html`<swizzle-blind-view .app=${app} .testId=${id ?? ""}></swizzle-blind-view>`;
    if (page === "guest" && app.canEdit) return html`<swizzle-guest-view .app=${app}></swizzle-guest-view>`;
    return html`<swizzle-menus-view .app=${app}></swizzle-menus-view>`;
  }

  static styles = [
    shared,
    css`
      :host {
        min-height: 100vh;
        background: var(--primary-background-color);
      }
      header {
        position: sticky;
        top: 0;
        z-index: 2;
        display: flex;
        align-items: center;
        gap: 4px;
        height: var(--header-height, 56px);
        padding: 0 4px;
        padding-top: env(safe-area-inset-top);
        background: var(--app-header-background-color, var(--primary-color));
        color: var(--app-header-text-color, var(--text-primary-color));
        border-bottom: var(--app-header-border-bottom, none);
      }
      header h1 {
        flex: 1;
        font-size: 20px;
        font-weight: 400;
        margin: 0 0 0 8px;
      }
      nav {
        position: sticky;
        top: calc(var(--header-height, 56px) + env(safe-area-inset-top));
        z-index: 1;
        display: flex;
        overflow-x: auto; /* seven tabs don't fit a phone */
        scrollbar-width: none;
        background: var(--primary-background-color);
        border-bottom: 1px solid var(--divider-color);
      }
      nav a {
        flex: 1 0 auto;
        box-sizing: border-box;
        height: 44px;
        line-height: 44px;
        padding: 0 14px;
        text-align: center;
        text-decoration: none;
        font-size: 15px;
        font-weight: 500;
        color: var(--secondary-text-color);
        border-bottom: 2px solid transparent;
      }
      nav a[aria-current="page"] {
        color: var(--primary-color);
        border-bottom-color: var(--primary-color);
      }
      nav a:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: -2px;
      }
      .count {
        display: inline-block;
        box-sizing: border-box;
        min-width: 20px;
        margin-inline-start: 6px;
        padding: 0 6px;
        border-radius: 10px;
        background: var(--primary-color);
        color: var(--text-primary-color);
        font-size: 12px;
        line-height: 20px;
      }
      .back {
        width: 48px;
        min-height: 48px;
        padding: 0;
        border: 0;
        color: inherit;
      }
      .toast-place {
        position: fixed;
        z-index: 3;
        inset: auto 0 calc(16px + env(safe-area-inset-bottom)) 0;
        display: flex;
        justify-content: center;
        pointer-events: none;
      }
      .toast {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        min-height: 48px;
        max-width: min(560px, calc(100vw - 24px));
        padding: 4px 8px 4px 16px;
        border-radius: 8px;
        background: #323232;
        color: #fff;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
        pointer-events: auto;
      }
      .toast span {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
        padding: 6px 8px 6px 0;
      }
      .toast.bad {
        background: #b3261e;
      }
      .toast button {
        border: 0;
        color: #9ecbff;
      }
      main {
        padding: 12px 12px 96px;
        max-width: 720px;
        margin: 0 auto;
      }
      .looking {
        display: flex;
        gap: 8px;
        margin: 0 4px 12px;
        --mdc-icon-size: 20px;
      }
      .looking ha-icon {
        flex: none;
      }
    `,
  ];
}
define("swizzle-panel", SwizzlePanel);
