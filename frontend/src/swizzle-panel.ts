// The Swizzle sidebar panel: loads the data and shows the current tab.

import "./i18n/panel.ts";
import { LitElement, html, css, nothing } from "lit";
import { api, type Hass, type SwizzleData } from "./api";
import { define } from "./define";
import { errorText, setLanguage, t } from "./i18n/index.ts";
import { fromPath, navigate, TABS, toPath, type Tab } from "./nav";
import { shared } from "./styles";

interface PanelRoute {
  prefix: string;
  path: string;
}

class SwizzlePanel extends LitElement {
  static properties = {
    hass: { attribute: false },
    narrow: { type: Boolean },
    route: { attribute: false },
    _data: { state: true },
    _error: { state: true },
  };
  hass!: Hass;
  narrow = false;
  route?: PanelRoute;
  _data?: SwizzleData;
  _error = "";

  private _started = false;
  private _shown?: Tab;

  protected scheduleUpdate(): void | Promise<unknown> {
    // Draw once the user's language is here.
    const wait = setLanguage(this.hass);
    return wait ? wait.then(() => super.scheduleUpdate()) : super.scheduleUpdate();
  }

  protected updated() {
    if (this.hass && !this._started) {
      this._started = true;
      void this.load();
    }
    // On a phone the tab bar scrolls: keep the current tab in view.
    if (this._shown !== this.current) {
      this._shown = this.current;
      this.renderRoot.querySelector('nav a[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
    }
  }

  private async load() {
    try {
      this._data = await api.data(this.hass);
      this._error = "";
    } catch (err) {
      this._error = errorText(err);
    }
  }

  private get current(): Tab {
    return fromPath(this.route?.path ?? "");
  }

  private open(ev: MouseEvent, tab: Tab) {
    // A click with a modifier opens the link in a new tab or window, as anywhere else.
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault();
    navigate(tab);
  }

  render() {
    const current = this.current;
    return html`
      <header>
        <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
        <h1>Swizzle</h1>
      </header>
      <nav aria-label=${t("nav.label")}>
        ${TABS.map(
          (tab) => html`<a href=${toPath(tab)} aria-current=${tab === current ? "page" : nothing} @click=${(ev: MouseEvent) => this.open(ev, tab)}>${t(`nav.${tab}`)}</a>`,
        )}
      </nav>
      <main>
        ${this._error
          ? html`<div class="error-box" role="alert">${this._error}</div>`
          : this._data
            ? this.renderTab(current)
            : html`<p class="muted">${t("common.loading")}</p>`}
      </main>
    `;
  }

  private renderTab(tab: Tab) {
    return html`<div class="card empty">
      <h2>${t("empty.title")}</h2>
      <p class="muted">${t(`empty.${tab}`)}</p>
    </div>`;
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
      main {
        padding: 12px 12px 96px;
        max-width: 720px;
        margin: 0 auto;
      }
      .empty {
        text-align: center;
        padding: 32px 16px;
      }
      .empty p {
        margin: 0;
      }
    `,
  ];
}
define("swizzle-panel", SwizzlePanel);
