// Printing a menu (SPEC §7c). The page that prints is a document of its own in a frame, so Home Assistant's sidebar
// isn't on the paper, and what is seen is what comes out.

import { css, html, nothing, type PropertyValues } from "lit";
import type { Menu } from "./api";
import { define } from "./define";
import { t } from "./i18n/index.ts";
import { companionApp, imageStyles, ImageView } from "./image-view";
import { menuChoice } from "./menu-bar.ts";
import { drawMenu, PRINT_OPTIONS, printDocument, printGroups, STYLES, type PrintOptions } from "./menu-print";
import { shared } from "./styles";

/** Kept while the panel is open. */
let last = PRINT_OPTIONS;
/** How wide the page is laid out, before it is scaled to the screen: A4 without its margins. */
const PAGE = 720;

class PrintView extends ImageView {
  static properties = { menuId: { attribute: false }, _options: { state: true }, _title: { state: true }, _scale: { state: true }, _height: { state: true } };
  menuId = "";
  _options: PrintOptions = last;
  _title = "";
  _scale = 1;
  _height = 1000;
  private sizes = new ResizeObserver(() => this.fit());

  private get menu(): Menu | undefined {
    return this.app.data.menus.find((one) => one.id === this.menuId);
  }

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("menuId")) this._title = this.menu?.name ?? "";
  }

  protected updated() {
    super.updated();
    const box = this.renderRoot.querySelector(".paper");
    if (box) this.sizes.observe(box);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.sizes.disconnect();
  }

  private get groups() {
    return printGroups(this.app, this.menu!, menuChoice(this.menu!, this.app.ready), this._options);
  }
  private get heading(): string {
    return this._title.trim() || this.menu!.name;
  }

  protected get what(): string {
    return this.menu ? JSON.stringify([this.heading, this._options, this.groups]) : "";
  }
  protected async draw(canvas: HTMLCanvasElement) {
    drawMenu(canvas, this.heading, this.groups, this._options);
    return this.heading;
  }

  private set(change: Partial<PrintOptions>) {
    this._options = last = { ...this._options, ...change };
  }

  render() {
    const { menu } = this;
    if (!menu) return html`<div class="card"><p class="muted">${t("menus.gone")}</p></div>`;
    const options = this._options;
    const app = companionApp();
    const { groups } = this;
    return html`
      <div class="card">
        <h2>${t("print.title")}</h2>
        <div class="field">${t("print.style")}
          <div class="choices" role="group" aria-label=${t("print.style")}>
            ${STYLES.map((style) => html`<button aria-pressed=${style === options.style} @click=${() => this.set({ style })}>${t(`print.${style}`)}</button>`)}
          </div>
        </div>
        <label>${t("print.heading")}<input maxlength="80" .value=${this._title} placeholder=${menu.name} @input=${(ev: Event) => (this._title = (ev.target as HTMLInputElement).value)} /></label>
        <div class="checks">
          ${(["ingredients", "glass", "strength", "drawing"] as const).map(
            (key) => html`<label class="check"><input type="checkbox" .checked=${options[key]} @change=${(ev: Event) => this.set({ [key]: (ev.target as HTMLInputElement).checked })} /><span>${t(`print.${key}`)}</span></label>`,
          )}
        </div>
        ${this.actions(app ? nothing : html`<button class="primary" @click=${this.print}><ha-icon icon="mdi:printer"></ha-icon>${t("print.print")}</button>`)}
        ${app ? html`<p class="muted">${t("print.inApp")}</p>` : nothing}
      </div>
      ${groups.length
        ? app
          ? this.image(this.heading)
          : html`<div class="paper" style=${`height:${Math.ceil(this._height * this._scale)}px`}>
              <iframe title=${this.heading} sandbox="allow-same-origin allow-modals" .srcdoc=${printDocument(this.heading, groups, options)} style=${`width:${PAGE}px;height:${this._height}px;transform:scale(${this._scale})`} @load=${this.fit}></iframe>
            </div>`
        : html`<div class="card"><p class="muted">${t("menus.empty")}</p></div>`}
    `;
  }

  private get frame(): HTMLIFrameElement | null {
    return this.renderRoot.querySelector("iframe");
  }

  /** The page as wide as the screen has room for, and as high as what is on it. */
  private fit = () => {
    const box = this.renderRoot.querySelector<HTMLElement>(".paper");
    const page = this.frame?.contentDocument;
    if (!box || !page?.body) return;
    this._scale = Math.min(1, box.clientWidth / PAGE);
    this._height = Math.max(page.body.scrollHeight, Math.round(PAGE * Math.SQRT2));
  };

  private print = () => {
    const page = this.frame?.contentWindow;
    page?.focus();
    page?.print();
  };

  static styles = [
    shared,
    imageStyles,
    css`
      h2 {
        margin-bottom: 12px;
      }
      p {
        margin: 0;
      }
      .choices {
        margin-top: 6px;
      }
      .checks {
        display: flex;
        flex-wrap: wrap;
        gap: 0 20px;
        margin-bottom: 4px;
      }
      .paper {
        position: relative;
        overflow: hidden;
        max-width: ${PAGE}px;
        margin: 0 auto 12px;
        background: #fff;
        border-radius: 6px;
        box-shadow: 0 1px 6px rgba(0, 0, 0, 0.25);
      }
      iframe {
        display: block;
        border: 0;
        background: #fff;
        transform-origin: 0 0;
      }
    `,
  ];
}
define("swizzle-print-view", PrintView);
